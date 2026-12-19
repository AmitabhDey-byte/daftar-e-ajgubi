"""Bengali letter-to-court workflow. Workers remain the existing four real agents."""
import asyncio,json,re,time,uuid
from typing import Literal
from fastapi import HTTPException
from pydantic import BaseModel,Field,ConfigDict
from psycopg.types.json import Jsonb
from .bureau_bank import lookup
from .voice_stream import cached,voice_id

NAMES={'nyara':'নেড়া (আপনি)','old_man':'বুড়ো','byakoron':'ব্যাকরণ শিং','budho':'বুধো','udo':'উদো','hijibijbij':'হিজিবিজবিজ','kakkeshwar':'কাক্কেশ্বর কুচকুচে','cat':'বেড়াল','ghost':'অফিসের ভূত','owl':'প্যাঁচা বিচারপতি'}
ROOMS={'budho':'ভূতনাথ লেন','udo':'মূল দপ্তর','hijibijbij':'পাশের গলি','kakkeshwar':'হিসাবঘর'}
NAMES.update({'tea_seller':'হরিপদ চাওয়ালা','peon':'গোপাল পিয়ন','visitor':'বিমলা','clerk':'নীরেন কেরানি','archivist':'হরিচরণ মহাফেজ','archive_assistant':'মলিনা','brahmadaitya':'ব্রহ্মদৈত্য','mecho_bhoot':'মেছো ভূত'})
PROFILES={'tea_seller':'Haripada is a cheerful tea seller with a brass kettle and an improved street tea cart. He has just physically served tea when scene is tea.','peon':'Gopal is a brisk office peon carrying a dispatch satchel.','visitor':'Bimala is a patient but sharp-witted petitioner in a red-bordered sari.','clerk':'Niren is an ink-stained office clerk.','archivist':'Haricharan is the elderly keeper of the Records Archive.','archive_assistant':'Molina catalogues files in the archive.','brahmadaitya':'A dignified learned Bengali folklore spirit in a dhoti with sacred thread; enjoys books and courteous conversation. Whimsical, not violent.','mecho_bhoot':'A mischievous fish-loving Bengali folklore spirit carrying a little fish basket. Roams the office and lanes, looking for fish, not victims.'}
VOICE_RULES='Write bilingual NPC dialogue for a whimsical haunted 1920s Calcutta office. text is an ENGLISH on-screen subtitle. spoken_text is its natural BENGALI spoken equivalent, in Bengali script for speech synthesis. Never put Bengali script in text. The Director Byakoron Singh is a horned goat with a B.A. certificate. The Little Old Man has a long green beard and carries letters. Nyara is the real user: never speak or decide for Nyara. Only the named recipient should speak in a chat. Keep each line short and expressive. Use natural pauses, contractions, exclamations or questions where they fit the mood of the speaker. Use actual provided task state. Never invent completion, arrivals, payment or outputs. Money is fictional play currency only.'
FALLBACK={
 'welcome':[('old_man','এই যে নেড়াবাবু! কী কাজ নিয়ে এসেছেন? চিঠিতে লিখে দিন, ব্যাকরণ শিং মশাইয়ের কাছে পৌঁছে দিচ্ছি।')],
 'received':[('old_man','আপনার চিঠি নিলাম। এইবার অধিকর্তার ঘরে যাচ্ছি—কাগজটা যেন নিজে থেকে পালিয়ে না যায়!')],
 'phone':[('byakoron','হ্যালো! বুধো, উদো, হিজিবিজবিজ আর কাক্কেশ্বর—সবাই আমার ঘরে এসো। নেড়াবাবুর কাজটা ভাগ করে নিতে হবে।')],
 'assigned':[('byakoron','বুধো খোঁজখবর নাও, হিজিবিজবিজ পরিকল্পনা করো। উদো কাজের ফল তৈরি করো, কাক্কেশ্বর সবটা যাচাই করে দেবে। নিজের নিজের জায়গায় যাও।')],
 'chaos':[('udo','আমার ফাইল কে সরিয়েছে? এই দপ্তরে কাগজেরও নিজের মত আছে!'),('kakkeshwar','হিসাবের মাঝখানে চেঁচামেচির খরচ কে দেবে?')],
 'ghost':[('ghost','কাজে ফিরে যাও, নইলে মরবে!')],
 'returning':[('byakoron','যথেষ্ট হয়েছে। যার যার ঘরে ফিরে যাও। কাজটা এখনও বাকি আছে!')],
 'result':[('byakoron','যাচাই করা কাজের ফল এসে গেছে। দরবারে পড়ে দেখুন। দপ্তরের ফি পাঁচটি নকল টাকা।')],
 'paid':[('byakoron','পাঁচটি নকল টাকা জমা পড়ল। রসিদ আর কাজের ফল আলমারিতে রইল। আবার আসবেন, নেড়াবাবু!')],
 'chat':[('byakoron','বলুন নেড়াবাবু, আপনার কাজ নিয়ে কী জানতে চান?')],
}
CAPTIONS={
 'welcome':['Ah, Nyara! What have you brought us? Put your assignment in a letter and I’ll take it to Byakoron Singh.'],
 'received':['Your letter is safe with me. Off to the Director—before the paperwork learns to escape.'],
 'phone':['Budho, Udo, Hijibijbij, Kakkeshwar! My chamber, now. Nyara has brought us an assignment.'],
 'assigned':['Budho will research, Hijibijbij will plan, Udo will produce the result, and Kakkeshwar will check it. Back to your posts.'],
 'chaos':['Who moved my file? Even the paperwork has opinions in this office!','And who is paying for the time wasted shouting?'],
 'ghost':['BACK TO WORK. OR JOIN THE DEAD.'],
 'returning':['Enough. Back to your own rooms. The assignment will not complete itself.'],
 'result':['The reviewed result is ready. Read it here in court. The bureau’s fee is five play rupees.'],
 'paid':['Five play rupees received. Your receipt and result are filed in the wardrobe. Do visit again, Nyara.'],
 'chat':['Yes, Nyara? What would you like to know about your assignment?'],
}
FALLBACK['tea']=[('tea_seller','এই নিন নেড়াবাবু, গরম চা। সাবধানে খাবেন—ভূতটা আবার পেয়ালার হিসাব চাইবে!')]
CAPTIONS['tea']=['Here you are, Nyara—hot tea. Mind the cup; the ghost insists on counting the crockery.']

def routine_lines(body):
    # Keep the authored scene timings. The first four lines already have recordings.
    if body.scene in ('welcome','phone','ghost','returning'):
        items=[(speaker,CAPTIONS[body.scene][i],text) for i,(speaker,text) in enumerate(FALLBACK[body.scene])]
    else:
        items=lookup(body.scene,body.speaker,body.user_text)
    if not items:return None
    return [{'speaker':s,'text':caption,'spoken_text':spoken,'emotion':'angry' if body.scene in ('ghost','chaos') else 'talking'}
            for s,caption,spoken in items]


class Input(BaseModel):model_config=ConfigDict(extra='forbid')
class Session(Input):session_id:uuid.UUID
class Letter(Session):prompt:str=Field(min_length=8,max_length=2200)
class Incident(Session):choice:Literal['pay','report']
class Advance(Input):event:Literal['begin_delivery','deliver_letter','telephone','assembled','court_ready','pay']
class Speech(Input):
    speaker:Literal['old_man','byakoron','budho','udo','hijibijbij','kakkeshwar','cat','ghost','owl','tea_seller','peon','visitor','clerk','archivist','archive_assistant','brahmadaitya','mecho_bhoot']
    text:str=Field(min_length=2,max_length=360,description='English on-screen subtitle. No Bengali script.')
    spoken_text:str=Field(min_length=2,max_length=360,description='Natural Bengali spoken equivalent, in Bengali script for TTS.')
    emotion:Literal['idle','talking','angry','surprised','happy']='talking'
class Script(Input):lines:list[Speech]=Field(min_length=1,max_length=6)
class Dialogue(Session):
    request_id:uuid.UUID
    scene:Literal['welcome','received','phone','assigned','chaos','ghost','returning','result','paid','chat','tea']
    commission_id:uuid.UUID|None=None
    user_text:str=Field(default='',max_length=1400)
    speaker:Literal['old_man','byakoron','budho','udo','hijibijbij','kakkeshwar','cat','owl','tea_seller','peon','visitor','clerk','archivist','archive_assistant','brahmadaitya','mecho_bhoot']='byakoron'
    channel:Literal['face_to_face','telephone']='face_to_face'

async def initialise(conn):
    await conn.execute('''CREATE TABLE IF NOT EXISTS bureau_sessions(
      id uuid PRIMARY KEY, wallet integer NOT NULL DEFAULT 100, created_at timestamptz DEFAULT now())''')
    await conn.execute('''CREATE TABLE IF NOT EXISTS bureau_commissions(
      id uuid PRIMARY KEY, session_id uuid NOT NULL REFERENCES bureau_sessions(id),
      created_at timestamptz DEFAULT now(), document jsonb NOT NULL)''')
    await conn.execute('''CREATE TABLE IF NOT EXISTS bureau_dialogues(
      id uuid PRIMARY KEY, session_id uuid NOT NULL REFERENCES bureau_sessions(id), commission_id uuid,
      created_at timestamptz DEFAULT now(), document jsonb NOT NULL)''')
    await conn.execute('''CREATE TABLE IF NOT EXISTS bureau_payments(
      commission_id uuid PRIMARY KEY REFERENCES bureau_commissions(id), amount integer NOT NULL,
      balance_after integer NOT NULL, created_at timestamptz DEFAULT now())''')

def mount(app,api):
    locks={}
    def ready():
        if not api.db_ready:raise HTTPException(503,'The records office is unavailable. Please try again shortly.')
    async def ensure_session(id):
        async with api.pool.connection() as conn:
            await conn.execute('INSERT INTO bureau_sessions(id) VALUES(%s) ON CONFLICT DO NOTHING',(id,))
    async def load_commission(id):
        async with api.pool.connection() as conn:
            row=await (await conn.execute('SELECT document FROM bureau_commissions WHERE id=%s',(id,))).fetchone()
        if not row:raise HTTPException(404,'This letter could not be found.')
        return row['document']

    @app.get('/api/bureau/session/{id}')
    async def session(id:uuid.UUID):
        ready();await ensure_session(id)
        async with api.pool.connection() as conn:
            wallet=await (await conn.execute('SELECT wallet FROM bureau_sessions WHERE id=%s',(id,))).fetchone()
            commissions=await (await conn.execute('SELECT document FROM bureau_commissions WHERE session_id=%s ORDER BY created_at DESC LIMIT 30',(id,))).fetchall()
            lines=await (await conn.execute('SELECT document,created_at FROM bureau_dialogues WHERE session_id=%s ORDER BY created_at LIMIT 240',(id,))).fetchall()
        return {'wallet':wallet['wallet'],'commissions':[row['document'] for row in commissions],'conversations':lines,'names':NAMES,'workplaces':ROOMS}

    @app.post('/api/bureau/letters')
    async def letter(body:Letter):
        ready();await ensure_session(body.session_id)
        prompt=body.prompt.strip()
        if len(prompt)<8:raise HTTPException(400,'Please describe the assignment in a little more detail.')
        async with api.pool.connection() as conn:
            await conn.execute('SELECT pg_advisory_xact_lock(1898)')
            active=await (await conn.execute("SELECT document FROM bureau_commissions WHERE session_id=%s AND document->>'phase' NOT IN ('paid','cancelled') ORDER BY created_at DESC LIMIT 1",(body.session_id,))).fetchone()
            if active:return active['document']
            id=str(uuid.uuid4())
            document={'id':id,'session_id':str(body.session_id),'prompt':prompt,'phase':'letter_ready','task_id':None,'fee':5,'currency':'fictional_rupees','created_at':time.time(),'history':[{'phase':'letter_ready','at':time.time()}]}
            await conn.execute('INSERT INTO bureau_commissions(id,session_id,document) VALUES(%s,%s,%s)',(id,body.session_id,Jsonb(document)))
        return document

    @app.post('/api/bureau/letters/{id}/incident')
    async def incident(id:uuid.UUID,body:Incident):
        # The secret transfer and its receipt share a transaction and a row lock.
        async with api.pool.connection() as conn,conn.transaction():
            row=await (await conn.execute('SELECT document FROM bureau_commissions WHERE id=%s AND session_id=%s FOR UPDATE',(id,body.session_id))).fetchone()
            if not row:raise HTTPException(404,'This letter could not be found.')
            document=row['document']
            if document['phase'] not in ('working','courtroom'):raise HTTPException(409,'This letter is not with the officers.')
            incident=document.setdefault('incident',{'state':'offered','bribe_paid':False})
            if body.choice=='pay':
                if incident['state']=='reported':raise HTTPException(409,'Brahmadaitya already knows.')
                if incident['bribe_paid']:return document
                balance=await (await conn.execute('UPDATE bureau_sessions SET wallet=wallet-2 WHERE id=%s AND wallet>=7 RETURNING wallet',(body.session_id,))).fetchone()
                if not balance:raise HTTPException(409,'Save five play rupees for the court.')
                incident.update(state='paid',bribe_paid=True,amount=2,balance_after=balance['wallet'],courier='mecho_bhoot')
            else:
                if incident['state']=='reported':return document
                incident.update(state='reported',witness='brahmadaitya')
            await conn.execute('UPDATE bureau_commissions SET document=%s WHERE id=%s',(Jsonb(document),id))
            return document

    @app.post('/api/bureau/letters/{id}/advance')
    async def advance(id:uuid.UUID,body:Advance):
        ready()
        transitions={'begin_delivery':('letter_ready','carrying'),'deliver_letter':('carrying','director_received'),
          'telephone':('director_received','assembling'),'assembled':('assembling','working'),
          'court_ready':('working','courtroom'),'pay':('courtroom','paid')}
        expected,target=transitions[body.event]
        async with api.pool.connection() as conn:
            row=await (await conn.execute('SELECT document FROM bureau_commissions WHERE id=%s FOR UPDATE',(id,))).fetchone()
            if not row:raise HTTPException(404,'This letter could not be found.')
            document=row['document']
            if document['phase']==target:return document
            if document['phase']!=expected:raise HTTPException(409,'The previous step has not finished yet.')
            if body.event=='assembled':
                assignment=api.Assignment(prompt=document['prompt'],request_id=id)
                task=await api.submit(assignment)
                document['task_id']=task['id']
                document['incident']={'state':'offered','bribe_paid':False}
            if body.event=='court_ready':
                task=await api.load(document['task_id'])
                if task['status']!='completed' or not task.get('deliverable'):raise HTTPException(409,'The four officers have not finished their work and review yet.')
                document['deliverable']=task['deliverable'];document['reviews']=task['reviews']
            if body.event=='pay':
                receipt=await (await conn.execute('SELECT amount,balance_after FROM bureau_payments WHERE commission_id=%s',(id,))).fetchone()
                if not receipt:
                    balance=await (await conn.execute('UPDATE bureau_sessions SET wallet=wallet-5 WHERE id=%s AND wallet>=5 RETURNING wallet',(document['session_id'],))).fetchone()
                    if not balance:raise HTTPException(409,'You need five play rupees to settle this bill.')
                    receipt={'amount':5,'balance_after':balance['wallet']}
                    await conn.execute('INSERT INTO bureau_payments(commission_id,amount,balance_after) VALUES(%s,5,%s)',(id,balance['wallet']))
                document['receipt']={**receipt,'currency':'fictional_rupees','paid_at':time.time()}
            document['phase']=target;document['history'].append({'phase':target,'at':time.time()})
            await conn.execute('UPDATE bureau_commissions SET document=%s WHERE id=%s',(Jsonb(document),id))
        return document

    @app.post('/api/bureau/dialogue')
    async def dialogue(body:Dialogue):
        ready();await ensure_session(body.session_id)
        key=str(body.request_id)
        async with locks.setdefault(key,asyncio.Lock()):
            async with api.pool.connection() as conn:
                old=await (await conn.execute('SELECT document FROM bureau_dialogues WHERE id=%s AND session_id=%s',(body.request_id,body.session_id))).fetchone()
                if old:return old['document']
                history=await (await conn.execute('SELECT document FROM bureau_dialogues WHERE session_id=%s ORDER BY created_at DESC LIMIT 8',(body.session_id,))).fetchall()
            commission=await load_commission(body.commission_id) if body.commission_id else None
            if commission and commission['session_id']!=str(body.session_id):raise HTTPException(404,'This letter does not belong to this session.')
            if body.scene=='result' and (not commission or commission['phase'] not in ('courtroom','paid')):raise HTTPException(409,'The court is not ready yet.')
            if body.scene=='paid' and (not commission or commission['phase']!='paid'):raise HTTPException(409,'The play money has not been received yet.')
            stored=routine_lines(body)
            task=await api.load(commission['task_id']) if not stored and commission and commission.get('task_id') else None
            context={'scene':body.scene,'user':body.user_text,'recipient':body.speaker,'recipient_profile':PROFILES.get(body.speaker,''),'channel':body.channel,'names':NAMES,'workplaces':ROOMS,
              'commission':commission,'task_status':task['status'] if task else 'not_started',
              'actual_result':(task.get('deliverable') or {}).get('markdown','')[:10000] if task else '',
              'recent_conversation':[{'user_text':row['document'].get('user_text',''),'lines':[{'speaker':line['speaker'],'text':line['text']} for line in row['document']['lines']]} for row in reversed(history)],
              'stage_direction':FALLBACK[body.scene]}
            source='gemini';error=None
            try:
                if stored:
                    value={'lines':stored}
                    usage={};source='bank'
                else:
                    value,usage,_=await api.provider.call(VOICE_RULES,
                      json.dumps(context,ensure_ascii=False),Script)
                if not all(re.search('[\u0980-\u09ff]',line['spoken_text']) for line in value['lines']):raise ValueError('Bengali speech required')
                if any(re.search('[\u0980-\u09ff]',line['text']) for line in value['lines']):raise ValueError('English subtitles required')
                if any(line['speaker']=='nyara' for line in value['lines']):raise ValueError('User controls Nyara')
                if body.scene=='chat' and any(line['speaker']!=body.speaker for line in value['lines']):raise ValueError('Only the recipient may answer')
            except Exception as failure:
                source='scripted';error='AI dialogue is unavailable for this line.'
                value={'lines':[{'speaker':speaker,'text':CAPTIONS[body.scene][index],'spoken_text':text,'emotion':'angry' if body.scene=='ghost' else 'talking'} for index,(speaker,text) in enumerate(FALLBACK[body.scene]) ]}
                usage={}
                if body.scene=='chat':value['lines'][0]['speaker']=body.speaker
                diagnostics={'kind':type(failure).__name__,'code':getattr(failure,'code',None)}
            else:diagnostics=None
            for line in value['lines']:
                clip=cached(voice_id(line['speaker'],line['spoken_text'],line['emotion']))
                if clip:line['audio_url']=clip['url']
            result={'id':key,'scene':body.scene,'user_text':body.user_text,'recipient':body.speaker,'channel':body.channel,
              'lines':value['lines'],'source':source,'error':error,'diagnostics':diagnostics,'usage':usage,'at':time.time()}
            async with api.pool.connection() as conn:
                await conn.execute('INSERT INTO bureau_dialogues(id,session_id,commission_id,document) VALUES(%s,%s,%s,%s) ON CONFLICT DO NOTHING',
                  (body.request_id,body.session_id,body.commission_id,Jsonb(result)))
            return result

    return {'load_commission':load_commission}
