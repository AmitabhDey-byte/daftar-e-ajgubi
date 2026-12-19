"""Build local, reusable Bengali dialogue. Run with python -m scripts.prime_bureau_voices."""
import asyncio
import time
import httpx
from backend.bureau_bank import CHAT,EVENTS,lookup
from backend.bureau import FALLBACK,CAPTIONS
from backend.voice_stream import BASE,Unsupported,cached,receive,save,voice_id
from backend.bureau_voice import Voice, legacy


def lines():
    for name in ('welcome','phone','ghost','returning'):
        for i,(speaker,text) in enumerate(FALLBACK[name]):
            yield speaker,CAPTIONS[name][i],text
    for speaker in CHAT:yield from lookup('chat',speaker,'hello')
    for event in EVENTS.values():yield from event
    for phrase in ('how are you','thank you','bye'):
        for speaker in CHAT:yield from lookup('chat',speaker,phrase)


async def main():
    bank=list(dict.fromkeys(lines()))
    failures=[]
    async with httpx.AsyncClient(base_url=BASE,timeout=180,trust_env=False) as client:
        for number,(speaker,caption,text) in enumerate(bank,1):
            emotion = 'angry' if (speaker,caption,text) in EVENTS['chaos'] else 'talking'
            key=voice_id(speaker,text,emotion)
            if cached(key):continue
            started=time.time()
            try:
                pcm=bytearray()
                try:
                    async for rate,channels,data in receive(client,speaker,text,emotion=emotion,steps=8):
                        pcm.extend(data)
                except (Unsupported, httpx.HTTPStatusError):
                    rate, channels, pcm = await legacy(client, Voice(speaker=speaker,text=text,emotion=emotion))
                saved=save(key,speaker,text,pcm,rate,channels,started)
                print(f'{number}/{len(bank)} {speaker} {saved["duration"]:.2f}s generated in {time.time()-started:.2f}s',flush=True)
            except Exception as error:
                print('Failed',speaker,type(error).__name__,str(error)[:140],flush=True)
                failures.append(key)
                if len(failures)>=3:break
            # Give live callers first chance at the local inference slot between lines.
            await asyncio.sleep(.5)
    print('Ready',sum(bool(cached(voice_id(s,t,'angry' if (s,c,t) in EVENTS['chaos'] else 'talking'))) for s,c,t in bank),'of',len(bank),flush=True)
    if failures:raise SystemExit(1)


if __name__=='__main__':asyncio.run(main())
