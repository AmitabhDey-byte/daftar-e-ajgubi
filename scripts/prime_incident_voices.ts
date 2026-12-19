import {scenes} from '../src/bureau/incident';
for(const {speaker,spoken_text:text,emotion} of Object.values(scenes).flat()){
  const job=await fetch('http://127.0.0.1:8000/api/bureau/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({speaker,text,emotion})});
  if(!job.ok)throw Error('Voice service returned '+job.status);
  const data=await job.json();
  console.log(speaker,data.id,data.status);
}
