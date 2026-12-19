"""Pre-render the tank scene and the washroom encounter using their final voice directions."""
import asyncio
import json
import time

import httpx

from backend.voice_stream import BASE, ROOT, cached, receive, save, voice_id


async def main():
    lines = json.loads((ROOT/'src/bureau/terraceDialogue.json').read_text(encoding='utf8'))
    lines.insert(0, dict(speaker='brahmadaitya', spoken_text='কী হয়েছে, ন্যাড়া?', emotion='curious'))
    lines[:0] = [
        dict(speaker='udo', spoken_text='এই যে ন্যাড়া, দুটো টাকা দিলেই তোমার ফাইলে ডানা গজাবে। চুপিচুপি মেছো ভূতকে দিয়ে দিও।', emotion='conspiratorial'),
        dict(speaker='udo', spoken_text='আচ্ছা আচ্ছা, আর ঘুষ চাইব না। কান থেকে কার্বন কাগজটা বার করে দাও!', emotion='shaken'),
    ]
    async with httpx.AsyncClient(base_url=BASE, timeout=120, trust_env=False) as client:
        for line in lines:
            speaker, text, emotion = (line[key] for key in ('speaker', 'spoken_text', 'emotion'))
            key = voice_id(speaker, text, emotion)
            if cached(key):
                print(speaker, 'cached', flush=True)
                continue
            started = time.time()
            pcm = bytearray()
            async for rate, channels, block in receive(client, speaker, text, emotion=emotion, steps=8):
                pcm.extend(block)
            result = save(key, speaker, text, pcm, rate, channels, started)
            print(speaker, 'ready', round(result['duration'], 2), 'seconds', flush=True)


if __name__ == '__main__':
    asyncio.run(main())
