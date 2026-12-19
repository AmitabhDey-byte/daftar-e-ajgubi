"""Bengali speech. The streaming endpoint and earlier job clients share one local cache."""
import asyncio
import base64
import json
import re
import time

import httpx
from fastapi import HTTPException
from fastapi.responses import FileResponse,StreamingResponse
from pydantic import BaseModel,Field

from .voice_stream import BASE,MODEL,OUT,Unsupported,cached,receive,save,voice_id,voice_options

gate=asyncio.Semaphore(1)
jobs={}


class Voice(BaseModel):
    text:str=Field(min_length=2,max_length=600)
    speaker:str=Field(min_length=1,max_length=32)
    emotion:str=Field(default='',max_length=32)


def phrases(text):
    """Use complete short sentences and breath pauses. Leave numbers and words intact."""
    if len(text)<=42:return [text]
    parts=[]
    for sentence in re.split(r'(?<=[।!?])\s*|(?<=\.)\s+',text.strip()):
        sentence=sentence.strip()
        if not sentence:continue
        while len(sentence)>68:
            end=next((m.end() for m in re.finditer(r'[,;:—]\s*',sentence[:65]) if m.start()>=18),None)
            if not end:end=sentence.rfind(' ',24,62)
            if end<0:break
            parts.append(sentence[:end].strip())
            sentence=sentence[end:].strip()
        if parts and len(sentence)<8:parts[-1]+=' '+sentence
        else:parts.append(sentence)
    return parts or [text]


async def legacy(client,body):
    """Fallback for Mirli builds that explicitly report no streaming support."""
    response=await client.post('/api/speak',json={'model':MODEL,
        'lines':[{'speaker':body.speaker,'text':body.text}],'steps':8,'cfg':1,
        'name':'OFFICE.EXE Bengali dialogue','tags':['office-exe','personal-prototype'],
        'request_options':voice_options(body.speaker,body.emotion)})
    response.raise_for_status()
    job=response.json()['job_id']
    for _ in range(900):
        state=(await client.get('/api/jobs/'+job)).json()
        if state['status']=='done':
            sound_id=state['result']['sounds'][0]
            sound=(await client.get('/api/sounds/'+sound_id)).json()
            if (sound.get('qa') or {}).get('verdict')=='fail':raise RuntimeError('Speech failed quality checks.')
            url=sound['file']
            if not url.startswith('/files/'):raise RuntimeError('Invalid sound file.')
            audio=await client.get(url)
            audio.raise_for_status()
            return wav_data(audio.content)
        if state['status'] in ('cancelled','error'):raise RuntimeError('Speech synthesis failed.')
        await asyncio.sleep(1)
    raise RuntimeError('Voice timed out.')


def wav_data(data):
    import io,wave
    with wave.open(io.BytesIO(data),'rb') as wav:
        if wav.getsampwidth()!=2:raise ValueError('PCM16 required.')
        return wav.getframerate(),wav.getnchannels(),wav.readframes(wav.getnframes())


async def generate(body):
    async with httpx.AsyncClient(base_url=BASE,timeout=180,trust_env=False) as client:
        parts=[body.text] if body.speaker in ('udo','charu','nalin','brahmadaitya') and len(body.text)<=100 else phrases(body.text)
        for phrase in parts:
            partial=voice_id(body.speaker,phrase,body.emotion)
            if cached(partial):
                yield wav_data((OUT/(partial+'.wav')).read_bytes())
                continue
            try:
                async for frame in receive(client,body.speaker,phrase,emotion=body.emotion,steps=8 if body.speaker in ('udo','charu','nalin','brahmadaitya') else 6):
                    yield frame
            except Unsupported:
                yield await legacy(client,Voice(speaker=body.speaker,text=phrase,emotion=body.emotion))


class VoiceJob:
    """Fan out a single synthesis to simultaneous readers, including late joiners."""
    def __init__(self,key,body):
        self.key=key
        self.record={'id':key,'status':'queued','speaker':body.speaker,'text':body.text,'created_at':time.time()}
        self.packets=[]
        self.changed=asyncio.Event()
        self.listeners=0
        self.keep=False
        self.task=asyncio.create_task(self.run(body))

    async def run(self,body):
        try:
            async with gate:
                hit=cached(self.key)
                if hit:
                    self.record=hit
                    return
                started=time.time()
                self.record.update(status='running',started_at=started)
                pcm=bytearray()
                layout=None
                async for rate,channels,chunk in generate(body):
                    if layout and layout!=(rate,channels):raise ValueError('Audio format changed.')
                    layout=(rate,channels)
                    pcm.extend(chunk)
                    self.packets.append(packet('audio',rate=rate,channels=channels,
                                               pcm=base64.b64encode(chunk).decode('ascii')))
                    self.changed.set()
                if not layout:raise RuntimeError('No audio returned.')
                self.record=save(self.key,body.speaker,body.text,pcm,*layout,started)
        except Exception as exc:
            self.record.update(status='error',error='Bengali speech is unavailable. Try again.',reason=type(exc).__name__)
        finally:
            self.changed.set()
            # Active response generators own their reference until the last byte.
            if self.record['status']!='error' and jobs.get(self.key) is self:jobs.pop(self.key,None)
            if self.record['status']=='error':
                self.packets.clear()
                asyncio.get_running_loop().call_later(90,self.forget_error)

    def forget_error(self):
        if jobs.get(self.key) is self:jobs.pop(self.key,None)


def packet(kind,**values):
    return (json.dumps({'type':kind,**values},separators=(',',':'))+'\n').encode()


def key_for(body):
    if not re.search('[\u0980-\u09ff]',body.text):raise HTTPException(400,'Speech requires a Bengali spoken line.')
    return voice_id(body.speaker,body.text,body.emotion)


def request_job(key,body):
    job=jobs.get(key)
    if not job or job.record['status']=='error':
        job=VoiceJob(key,body)
        jobs[key]=job
    return job


async def stream(key,body):
    hit=cached(key)
    if hit:
        yield packet('ready',url=hit['url'],duration=hit['duration'],cached=True)
        return
    job=request_job(key,body)
    job.listeners+=1
    index=0
    try:
        while True:
            while index<len(job.packets):
                yield job.packets[index]
                index+=1
            if job.record['status']=='done':
                yield packet('ready',url=job.record['url'],duration=job.record['duration'],cached=not index)
                break
            if job.record['status']=='error':
                yield packet('error',message=job.record['error'])
                break
            job.changed.clear()
            await job.changed.wait()
    finally:
        job.listeners-=1
        if not job.listeners and not job.keep and not job.task.done():
            if jobs.get(key) is job:jobs.pop(key,None)
            job.task.cancel()


def mount(app):
    @app.get('/api/bureau/voice/health')
    async def health():
        try:
            async with httpx.AsyncClient(base_url=BASE,timeout=3,trust_env=False) as client:
                report=(await client.get('/api/health')).json()
                model=(await client.get('/api/models/'+MODEL)).json()
                return {'service':'Mirli / Soundbox','connected':True,'device':report.get('device'),'model':MODEL,
                        'model_status':model.get('status'),'bengali':True,'streaming':model.get('supports',{}).get('streaming',False),
                        'license':'CC-BY-NC, approved personal prototype'}
        except Exception:return {'service':'Mirli / Soundbox','connected':False,'model':MODEL,'bengali':False}

    @app.post('/api/bureau/voice/stream')
    async def voice_stream(body:Voice):
        key=key_for(body)
        return StreamingResponse(stream(key,body),media_type='application/x-ndjson',
            headers={'Cache-Control':'no-store','X-Accel-Buffering':'no'})

    @app.post('/api/bureau/voice')
    async def voice(body:Voice):
        key=key_for(body)
        hit=cached(key)
        if hit:return hit
        job=request_job(key,body)
        job.keep=True
        return job.record

    @app.get('/api/bureau/voice/{id}/status')
    async def status(id:str):
        if re.fullmatch('[a-f0-9]{32}',id):
            if id in jobs:return jobs[id].record
            hit=cached(id)
            if hit:return hit
        raise HTTPException(404,'This voice job could not be found.')

    @app.get('/api/bureau/audio/{id}.wav')
    async def audio(id:str):
        if not re.fullmatch('[a-f0-9]{32}',id):raise HTTPException(404)
        file=OUT/(id+'.wav')
        if not file.is_file():raise HTTPException(404)
        return FileResponse(file,media_type='audio/wav',headers={'Cache-Control':'private, max-age=31536000, immutable'})
