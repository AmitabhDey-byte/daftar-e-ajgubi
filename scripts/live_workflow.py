"""Run acceptance D against the actual local API; never substitute a mock."""
import json,time,uuid,sys
from pathlib import Path
import httpx
client=httpx.Client(base_url='http://127.0.0.1:8000',timeout=20)
health=client.get('/api/health').json()
if not health.get('gemini'):
    print('BLOCKED: configure GEMINI_API_KEY in .env.local. No Gemini run has been verified.');sys.exit(2)
response=client.post('/api/tasks/'+sys.argv[1]+'/resume') if len(sys.argv)>1 else client.post('/api/tasks',json={'prompt':"Research three possible ways to improve the bureau's document management system and prepare a recommendation report.",'request_id':str(uuid.uuid4())})
response.raise_for_status();id=response.json()['id'];last=None
deadline=time.monotonic()+900
while time.monotonic()<deadline:
    task=next(t for t in client.get('/api/tasks').json()['tasks'] if t['id']==id)
    status=(task['status'],task['active_role'],task['revision'])
    if status!=last:print('Assignment:',id,*status,flush=True);last=status
    if task['status'] in ('completed','failed','rejected','interrupted'):
        output=Path(__file__).resolve().parents[1]/'art-source/quality-review/live-workflow.json'
        output.write_text(json.dumps(task,indent=2),encoding='utf-8')
        output.with_name('live-workflow-'+id+'.json').write_text(json.dumps(task,indent=2),encoding='utf-8')
        if task['status']!='completed':print('NOT PASSED:',task.get('error'));sys.exit(1)
        assert set(s['role'] for s in task['stages'] if s['status']=='completed')=={'research','planning','execution','quality'}
        assert task['deliverable']['markdown'] and task['reviews'][-1]['accepted']
        print('PASS: live Gemini four-worker report, QC and persisted deliverable verified.',flush=True);sys.exit(0)
    time.sleep(3)
print('NOT PASSED: timed out; assignment remains persisted for inspection.');sys.exit(1)
