"""Credential-safe model/quota diagnostics. Never prints the key or request headers."""
import os,json,sys
from pathlib import Path
from dotenv import dotenv_values
from google import genai
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
config=dotenv_values(ROOT/'.env.local')
key=os.getenv('GEMINI_API_KEY') or config.get('GEMINI_API_KEY')
client=genai.Client(api_key=key)
model=sys.argv[1] if len(sys.argv)>1 else os.getenv('GEMINI_MODEL') or config.get('GEMINI_MODEL') or 'gemini-3.5-flash-lite'
try:
    available=[m.name for m in client.models.list() if 'generateContent' in (m.supported_actions or []) and ('flash' in m.name or 'pro' in m.name)]
    print('Available text models:',json.dumps(available),flush=True)
    search=len(sys.argv)>2 and sys.argv[2]=='search'
    options={'max_output_tokens':600}
    if search:options['tools']=[{'google_search':{}}]
    if len(sys.argv)>2 and sys.argv[2]=='schema':
        from backend.app import SourcePlan
        options.update(response_json_schema=SourcePlan.model_json_schema(),response_mime_type='application/json')
    response=client.models.generate_content(model=model,contents='Find one official source about document management systems.' if search else 'Reply with OK.',config=options)
    print('Plain generation succeeded:',bool(response.text),flush=True)
except Exception as error:
    print('API status:',getattr(error,'code',None),flush=True)
    print('Diagnostic:',str(getattr(error,'message',str(error))).replace(key,'[redacted]')[:1800],flush=True)
    data=getattr(error,'details',{})
    details=data.get('error',{}).get('details',[]) if isinstance(data,dict) else []
    for detail in details:
        if 'violations' in detail:
            print('Quota violations:',json.dumps(detail['violations']).replace(key,'[redacted]'),flush=True)
        if 'retryDelay' in detail:print('Retry delay:',detail['retryDelay'],flush=True)
finally:client.close()
