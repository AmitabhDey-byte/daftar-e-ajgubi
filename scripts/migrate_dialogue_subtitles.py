"""Add English captions to known pre-correction dialogue; preserve all Bengali speech."""
import os
from pathlib import Path
import psycopg
from psycopg.types.json import Jsonb
from dotenv import load_dotenv
from backend.bureau import FALLBACK,CAPTIONS

ROOT=Path(__file__).resolve().parents[1]
load_dotenv(ROOT/'.env.local');load_dotenv(ROOT/'.env')
translations={text:CAPTIONS[scene][index] for scene,lines in FALLBACK.items() for index,(_,text) in enumerate(lines)}
translations.update({
    'আরে নেড়াবাবু চুপ করুন! আমার শিংয়ের মাঝখানে কাগজের জাহাজ ওড়াচ্ছেন কেন?':'Quiet, Nyara! Why are you flying paper aeroplanes between my horns?',
    'সবুজ দাড়িতে টান পড়লে কি আর দপ্তর চলে মশাই!':'How can an office function when someone keeps pulling the green beard?',
})
count=0
with psycopg.connect(os.getenv('DATABASE_URL','postgresql://bureau@127.0.0.1:55432/bureau')) as conn:
    for id,document in conn.execute('SELECT id,document FROM bureau_dialogues'):
        changed=False
        for line in document['lines']:
            if line['text'] in translations and not line.get('spoken_text'):
                line['spoken_text']=line['text'];line['text']=translations[line['text']]
                line['subtitle_translation']='authored';changed=True
        if changed:
            conn.execute('UPDATE bureau_dialogues SET document=%s WHERE id=%s',(Jsonb(document),id));count+=1
print('Added English captions to',count,'saved exchanges; Bengali speech preserved.')
