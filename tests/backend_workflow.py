"""Real PostgreSQL integration tests with an explicitly fake provider in a throwaway DB.
No Gemini requests and no writes to the game's bureau database.
"""
import asyncio, json, os, selectors, time, uuid
import psycopg, httpx
from psycopg.conninfo import conninfo_to_dict, make_conninfo
from dotenv import load_dotenv
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
load_dotenv(ROOT/'.env.local');load_dotenv(ROOT/'.env')
base=os.getenv('DATABASE_URL','postgresql://bureau@127.0.0.1:55432/bureau')
db='bureau_test_'+uuid.uuid4().hex[:10]
config=conninfo_to_dict(base);config['dbname']=db
os.environ['DATABASE_URL']=make_conninfo(**config)
with psycopg.connect(base,autocommit=True) as connection:
    connection.execute(psycopg.sql.SQL('CREATE DATABASE {}').format(psycopg.sql.Identifier(db)))

from backend import app as api

@api.app.get('/api/test-unexpected-error')
async def unexpected_fixture():raise RuntimeError('private-test-diagnostic')

class TestProvider:
    client=None
    configured=False
    reject=False
    fail_revision=False
    calls=[]
    def connect(self):return self.configured
    async def call(self,instruction,contents,schema=None,search=False):
        self.calls.append((instruction,schema.__name__ if schema else 'search'))
        await asyncio.sleep(.025)
        data=json.loads(contents) if schema else {}
        if search:return {'text':'Test evidence only.'},{'total_token_count':8},[{'title':'Test source','url':'https://example.com/test'}]
        if schema.__name__=='Script':return {'lines':[{'speaker':data['recipient'],'text':'Test reply about your assignment.','spoken_text':'আপনার কাজ নিয়ে পরীক্ষার উত্তর।','emotion':'talking'}]},{'total_token_count':12},[]
        if schema is api.SourcePlan:value={'sources':[{'title':'Test one','url':'https://example.com/test'},{'title':'Test two','url':'https://example.com/test2'}]}
        elif schema is api.Research:value={'findings':['Test evidence.'],'sources':[{'title':'Test source','url':'https://example.com/test','claim':'Test evidence.'}],'limitations':['Test provider.']}
        elif schema is api.Plan:value={'steps':['Research','Draft','Review'],'dependencies':['Research before drafting'],'acceptance':['Three options','Recommendation','Citations'],'risks':['Test data only']}
        elif schema is api.Document:
            if self.fail_revision and data['revision']==1:
                self.fail_revision=False
                raise RuntimeError('Intentional test failure')
            value={'title':'TEST deliverable','markdown':'Test document, never a real Gemini result. '+('Document control and test evidence. '*12),'limitations':['Test fixture only.']}
        else:
            checks=[{'criterion':name,'passed':not self.reject,'reason':'Test criterion check.'} for name in ('Three options','Recommendation','Citations')]
            value={'approved':not self.reject,'checks':checks,'revisions':['Revise the test document.'] if self.reject else []}
            self.reject=False
        return schema.model_validate(value).model_dump(),{'total_token_count':12},[]

async def wait(client,id,statuses):
    for _ in range(200):
        tasks=(await client.get('/api/tasks')).json()['tasks']
        task=next(t for t in tasks if t['id']==id)
        if task['status'] in statuses:return task
        await asyncio.sleep(.025)
    raise AssertionError('Worker did not settle')

async def main():
    fake=TestProvider();api.provider=fake
    async def fixture_fetch(candidates):return [{'title':'Test source','url':'https://example.com/test','excerpt':'Test evidence only.'}],[{'tool':'public_https_fetch','status':'completed','sources':candidates}]
    api.fetch_evidence=fixture_fetch
    async with api.lifespan(api.app):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app,raise_app_exceptions=False),base_url='http://test') as client:
            unexpected=await client.get('/api/test-unexpected-error')
            assert unexpected.status_code==500 and unexpected.headers['content-type']=='application/json'
            assert 'detail' in unexpected.json() and 'private-test-diagnostic' not in unexpected.text
            print('PASS unexpected server failures return a safe JSON error',flush=True)
            payload={'prompt':'TEST: prepare a document control recommendation.','request_id':str(uuid.uuid4())}
            response=await client.post('/api/tasks',json=payload)
            assert response.status_code==503
            assert (await client.get('/api/tasks')).json()['tasks']==[]
            print('PASS missing-key failure creates no fabricated task',flush=True)
            fake.configured=True
            first=await client.post('/api/tasks',json=payload)
            duplicate=await client.post('/api/tasks',json=payload)
            assert first.json()['id']==duplicate.json()['id']
            task=await wait(client,first.json()['id'],{'completed','failed'})
            assert task['status']=='completed',task
            assert {s['role'] for s in task['stages']}==set(api.ROLES)
            assert task['deliverable']['title']=='TEST deliverable'
            assert task['stages'][0]['tool_calls'][0]['sources']
            assert task['reviews'][0]['accepted']
            assert len({instruction for instruction,_ in fake.calls})==4
            loaded=await api.load(task['id']);assert loaded['deliverable']==task['deliverable']
            print('PASS four separate contexts, grounding records, schemas, idempotency and PostgreSQL output',flush=True)
            fake.reject=True;fake.fail_revision=True
            second=(await client.post('/api/tasks',json={'prompt':'TEST: revised report with deliberate interrupted revision.','request_id':str(uuid.uuid4())})).json()
            failed=await wait(client,second['id'],{'failed'})
            assert failed['revision']==1
            route='/api/tasks/'+second['id']+'/resume'
            retries=await asyncio.gather(client.post(route),client.post(route))
            assert all(res.status_code==200 and res.json()['id']==second['id'] for res in retries)
            assert all(res.json()['status'] in ('queued','running','revising','completed') for res in retries)
            resumed=await wait(client,second['id'],{'completed','failed'})
            assert resumed['status']=='completed',resumed
            assert len([s for s in resumed['stages'] if s['role']=='research'])==1
            assert (await client.post(route)).json()['status']=='completed'
            assert len(resumed['reviews'])==2
            assert resumed['reviews'][0]['accepted'] is False and resumed['reviews'][1]['accepted'] is True
            assert any(s['role']=='execution' and s['revision']==1 and s['status']=='completed' for s in resumed['stages'])
            print('PASS rejection, revision, failure persistence and resume without reusing stale QC',flush=True)
            session=str(uuid.uuid4())
            report=await client.post('/api/reports',json={'session_id':session,'summary':{'events':[{'type':'TEST'}],'productivity':25,'chaos':60}})
            assert report.json()['saved']
            assert (await client.get('/api/reports')).json()['reports'][0]['summary']['chaos']==60
            print('PASS daily report persistence',flush=True)
            letter=(await client.post('/api/bureau/letters',json={'session_id':session,'prompt':'TEST: research document management and write a recommendation.'})).json()
            assert letter['phase']=='letter_ready' and letter['task_id'] is None
            async def event(name):return await client.post('/api/bureau/letters/'+letter['id']+'/advance',json={'event':name})
            assert (await event('pay')).status_code==409
            complaint='/api/bureau/letters/'+letter['id']+'/incident'
            report={'session_id':session,'choice':'report'}
            assert (await client.post(complaint,json=report)).status_code==409
            for name in ['begin_delivery','deliver_letter','telephone','assembled']:assert (await event(name)).status_code==200
            commissioned=(await client.get('/api/bureau/session/'+session)).json()['commissions'][0]
            await wait(client,commissioned['task_id'],{'completed'})
            assert (await event('court_ready')).json()['deliverable']['title']=='TEST deliverable'
            reported=(await client.post(complaint,json=report)).json()
            assert reported['incident']['state']=='reported' and not reported['incident']['bribe_paid']
            assert reported['deliverable']['title']=='TEST deliverable'
            receipt=(await event('pay')).json()['receipt']
            assert (await client.post(complaint,json=report)).status_code==409
            assert receipt['balance_after']==95
            assert (await event('pay')).json()['receipt']==receipt
            dialogue={'session_id':session,'request_id':str(uuid.uuid4()),'scene':'chat','speaker':'budho','commission_id':letter['id'],'user_text':'What did you find?','channel':'telephone'}
            reply=(await client.post('/api/bureau/dialogue',json=dialogue)).json()
            assert reply['source']=='gemini' and reply['lines'][0]['speaker']=='budho'
            assert reply['channel']=='telephone'
            assert reply['lines'][0]['text'].isascii() and 'আপনার' in reply['lines'][0]['spoken_text']
            assert (await client.post('/api/bureau/dialogue',json=dialogue)).json()==reply
            saved=(await client.get('/api/bureau/session/'+session)).json()
            assert saved['wallet']==95 and saved['conversations'][0]['document']['user_text']=='What did you find?'
            print('PASS letter state guards, four-worker commission, bilingual dialogue, persistence and exactly-once play payment',flush=True)
            count=len(api.provider.calls)
            for speaker in ('udo','visitor','byakoron','cat','mecho_bhoot'):
                for greeting in ('','Hello!', 'How are you?', 'thanks', 'bye'):
                    item={**dialogue,'request_id':str(uuid.uuid4()),'speaker':speaker,'user_text':greeting}
                    cached_reply=(await client.post('/api/bureau/dialogue',json=item)).json()
                    assert cached_reply['source']=='bank' and cached_reply['lines'][0]['speaker']==speaker
                    assert cached_reply['lines'][0]['spoken_text'] and cached_reply['lines'][0]['text'][0].isascii()
            assert len(api.provider.calls)==count
            custom={**dialogue,'request_id':str(uuid.uuid4()),'user_text':'Hello, how is the assignment going?'}
            assert (await client.post('/api/bureau/dialogue',json=custom)).json()['source']=='gemini'
            print('PASS local greeting and small-talk routing with live question bypass',flush=True)
            prompt='We have ₹100 for tea for 20 staff. Tea costs ₹3 per cup, biscuits ₹2. Calculate the budget.'
            assert api.supplied_budget(prompt)
            assert not api.supplied_budget(prompt+' Research current market prices and cite sources.')
            example=(await client.post('/api/tasks',json={'request_id':str(uuid.uuid4()),'prompt':prompt})).json()
            ready=await wait(client,example['id'],{'completed','failed'})
            assert ready['status']=='completed'
            assert [s['role'] for s in ready['stages']]==list(api.ROLES)
            assert ready['stages'][0]['evidence_basis']=='assignment' and ready['stages'][0]['output']['sources']==[]
            print('PASS supplied prices reach all four officers without web research',flush=True)
            long_session=str(uuid.uuid4())
            long_prompt='X'*2200
            long_letter=(await client.post('/api/bureau/letters',json={'session_id':long_session,'prompt':long_prompt})).json()
            for name in ['begin_delivery','deliver_letter','telephone','assembled']:
                accepted=await client.post('/api/bureau/letters/'+long_letter['id']+'/advance',json={'event':name})
                assert accepted.status_code==200,accepted.text
            url='/api/bureau/letters/'+long_letter['id']+'/incident'
            async def choose(choice):
                return await client.post(url,json={'session_id':long_session,'choice':choice})
            assert (await client.post(url,json={'session_id':str(uuid.uuid4()),'choice':'pay'})).status_code==404
            assert accepted.json()['incident']['state']=='offered'
            twice=await asyncio.gather(choose('pay'),choose('pay'))
            assert all(r.json()['incident']['bribe_paid'] and r.json()['incident']['balance_after']==98 for r in twice)
            assert (await choose('report')).json()['incident']['state']=='reported'
            assert (await choose('pay')).status_code==409
            assert (await client.get('/api/bureau/session/'+long_session)).json()['wallet']==98
            print('PASS Mechho courier debit is atomic and reporting closes the offer',flush=True)
            long_task=await wait(client,accepted.json()['task_id'],{'completed','failed'})
            assert long_task['status']=='completed'
            assert long_prompt in long_task['prompt'],'Long letters must not be silently truncated'
            assert (await client.post('/api/bureau/letters/'+long_letter['id']+'/advance',json={'event':'court_ready'})).status_code==200
            paid=(await client.post('/api/bureau/letters/'+long_letter['id']+'/advance',json={'event':'pay'})).json()
            assert paid['incident']['bribe_paid'] and paid['incident']['state']=='reported'
            assert paid['receipt']['amount']==5 and paid['receipt']['balance_after']==93
            print('PASS maximum-length letter reaches all four officers without an internal validation failure',flush=True)
    print('All backend integration checks passed. Gemini was mocked, not live.',flush=True)

try:
    asyncio.run(main(),loop_factory=lambda:asyncio.SelectorEventLoop(selectors.SelectSelector()))
finally:
    with psycopg.connect(base,autocommit=True) as connection:
        connection.execute(psycopg.sql.SQL('DROP DATABASE {} WITH (FORCE)').format(psycopg.sql.Identifier(db)))
