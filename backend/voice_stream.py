"""Local speech transport and cache shared by the live server and voice bank builder."""
import asyncio
import base64
import hashlib
import json
import os
import re
import time
import uuid
import wave
from pathlib import Path

import httpx

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.local/bureau-audio'
OUT.mkdir(parents=True,exist_ok=True)
BASE=os.getenv('MIRLI_URL','http://127.0.0.1:17494')
MODEL=os.getenv('MIRLI_TTS_MODEL','audiocpp-omnivoice')


VOICE_DESIGN = {
    'udo': 'male, middle-aged, low pitch',
    'charu': 'female, young adult, moderate pitch',
    'nalin': 'male, young adult, moderate pitch',
    'brahmadaitya': 'male, elderly, very low pitch',
}
VOICE_SPEED = {
    'startled': '1.12', 'flustered': '1.08', 'teasing': '0.94',
    'shy': '0.92', 'pleading': '0.91', 'amused': '1.03',
    'angry': '1.11', 'conspiratorial': '0.94', 'curious': '0.93', 'worried': '0.95', 'shaken': '1.1',
}


def voice_options(speaker, emotion):
    options = {'language': 'bn'}
    if 'omnivoice' in MODEL and speaker in VOICE_DESIGN:
        options['instruct'] = VOICE_DESIGN[speaker]
        if emotion in VOICE_SPEED:
            options['speed'] = VOICE_SPEED[emotion]
    return options


def voice_id(speaker, text, emotion=''):
    options = voice_options(speaker, emotion)
    base = MODEL+'\0'+speaker+'\0'+text
    if 'instruct' in options:
        base += '\0voice-design-v1\0'+json.dumps(options, sort_keys=True)
    return hashlib.sha256(base.encode()).hexdigest()[:32]


def cached(key):
    try:
        data=json.loads((OUT/(key+'.json')).read_text(encoding='utf-8'))
        if data.get('id')==key and data.get('status')=='done' and (OUT/(key+'.wav')).stat().st_size>100:
            return data
    except (OSError,ValueError,TypeError):
        pass
    return None


def save(key,speaker,text,pcm,rate,channels,started):
    if not pcm or len(pcm)<200*channels or len(pcm)%(2*channels):
        raise RuntimeError('Incomplete speech audio.')
    record=dict(id=key,text=text,speaker=speaker,model=MODEL,status='done',
                started_at=started,created_at=started,completed_at=time.time(),
                url='/api/bureau/audio/'+key+'.wav',duration=len(pcm)/(2*channels*rate),
                license='CC-BY-NC, approved personal non-commercial prototype')
    tmp=OUT/(key+'-'+uuid.uuid4().hex+'.tmp')
    try:
        with wave.open(str(tmp),'wb') as out:
            out.setnchannels(channels)
            out.setsampwidth(2)
            out.setframerate(rate)
            out.writeframes(pcm)
        tmp.replace(OUT/(key+'.wav'))
        tmp.write_text(json.dumps(record,ensure_ascii=False),encoding='utf8')
        tmp.replace(OUT/(key+'.json'))
    finally:
        tmp.unlink(missing_ok=True)
    return record


class Unsupported(Exception):
    pass


async def receive(client, speaker, text, attempts=300, emotion='', steps=6):
    """Parse the service's SSE boundaries. Never commit a truncated stream."""
    params={'model':MODEL,'text':text,'steps':steps,'cfg':1,'format':'sse','save':False,
            'request_options':voice_options(speaker, emotion),
            'seed':int(hashlib.sha256(speaker.encode()).hexdigest()[:7],16)}
    for _ in range(attempts):
        async with client.stream('POST','/api/speak/stream',json=params) as response:
            if response.status_code==409:
                info=json.loads(await response.aread())
                if info.get('reason')!='busy':raise Unsupported()
            elif response.status_code in (404,405,501):
                raise Unsupported()
            else:
                response.raise_for_status()
                event=''
                rate=channels=sequence=0
                async for line in response.aiter_lines():
                    if line.startswith('event:'):
                        event=line[6:].strip()
                    elif line.startswith('data:'):
                        data=json.loads(line[5:])
                        if event=='start':
                            rate,channels=int(data['sample_rate']),int(data['channels'])
                            if not (8000<=rate<=96000 and channels in (1,2) and data['encoding']=='pcm_s16le'):
                                raise RuntimeError('Unexpected speech format.')
                        elif event=='audio':
                            pcm=base64.b64decode(data['pcm'],validate=True)
                            if not rate or data['seq']!=sequence or len(pcm)!=data['frames']*channels*2:
                                raise RuntimeError('Invalid speech packet.')
                            sequence+=1
                            if pcm:yield rate,channels,pcm
                        elif event=='error':
                            raise RuntimeError('The synthesizer interrupted the line.')
                        elif event=='done' and sequence:
                            return
                raise RuntimeError('Speech ended before the final packet.')
        await asyncio.sleep(.2 if attempts==300 else 1)
    raise RuntimeError('The voice service is busy.')
