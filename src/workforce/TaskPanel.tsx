import { useEffect, useRef, useState } from 'react';
import { OFFICERS, connectWorkforce, useWorkforce, type Role } from './store';
import { names } from '../Character';
import { useGameStore } from '../game/store';
import {readJsonResponse} from '../api/http';
const SAMPLE="Research three possible ways to improve the bureau's document management system and prepare a recommendation report.";
const TITLE={research:'Research Officer',planning:'Planning Officer',execution:'Execution Officer',quality:'Quality Control'};

export function TaskPanel() {
  const tasks=useWorkforce(s=>s.tasks),health=useWorkforce(s=>s.health),connected=useWorkforce(s=>s.connected);
  const [prompt,setPrompt]=useState(SAMPLE),[busy,setBusy]=useState(false),[error,setError]=useState(''),[selected,setSelected]=useState<string|null>(null);
  const request=useRef(crypto.randomUUID());
  const panel=useGameStore(s=>s.panel),setPanel=useGameStore(s=>s.setPanel);
  useEffect(connectWorkforce,[]);
  const task=tasks.find(task=>task.id===selected) ?? tasks[0];
  const submit=async()=>{
    setBusy(true);setError('');
    try {
      const response=await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({prompt,request_id:request.current})});
      const data=await readJsonResponse<{id:string}>(response,'The assignment could not be submitted.');
      setSelected(data.id);request.current=crypto.randomUUID();
    } catch(error){setError(error instanceof Error?error.message:'API connection unavailable.');}
    finally {setBusy(false);}
  };
  const resume=async()=>{
    if(!task)return;
    try{
      const response=await fetch('/api/tasks/'+task.id+'/resume',{method:'POST'}),data=await readJsonResponse<{id:string}>(response,'Could not resume the assignment.');
      setSelected(data.id);setError('');
    }catch(error){setError(error instanceof Error?error.message:'Office service unavailable.');}
  };
  return panel==='tasks'?<section className="workforce-panel" aria-label="Employee and task interface">
    <header><div><span className="office-kicker">Director’s assignment desk</span><h2>Office workforce</h2></div>
      <button className="office-secondary" onClick={()=>setPanel(null)}>Close tasks</button></header>
    <p>{connected?'Live office connection':'Connecting to the office service'} · {health?.database?'PostgreSQL ready':'Database unavailable'} · {health?.gemini?'Gemini configured':'Gemini key required'}</p>
    <form onSubmit={event=>{event.preventDefault();void submit();}}>
      <label htmlFor="assignment-prompt">Assignment</label>
      <textarea id="assignment-prompt" value={prompt} onChange={event=>{setPrompt(event.target.value);request.current=crypto.randomUUID();}} rows={3} minLength={15} maxLength={2200}/>
      <button className="office-primary" disabled={busy || !connected || !health?.gemini} type="submit">{busy?'Submitting…':'Submit to Director'}</button>
    </form>
    {!health?.gemini && <p role="status">Configure GEMINI_API_KEY in the local environment file to run the officers.</p>}
    {error && <p role="alert">{error}</p>}
    <div className="assignment-list">{tasks.map(item=><button key={item.id} className="office-secondary" aria-pressed={task?.id===item.id} onClick={()=>setSelected(item.id)}>{item.prompt.slice(0,45)} · {item.id.slice(0,8)} · {item.status}</button>)}</div>
    {task && <>
      <h3>{task.prompt}</h3><p>Status {task.status} · revision {task.revision}</p>
      <div className="officer-grid">{(Object.keys(OFFICERS) as Role[]).map(role=>{
        const stage=[...task.stages].reverse().find(s=>s.role===role);
        return <article key={role}><span className="office-kicker">{TITLE[role]}</span>
          <b>{names[OFFICERS[role]]}</b><p>{stage?.status ?? 'Waiting on dependencies'}</p>
          <small>{stage?.permissions.join(', ')}</small>
        </article>;
      })}</div>
      <p>{new Set(task.stages.filter(s=>s.status==='completed').map(s=>s.role)).size} of 4 officers have submitted work.</p>
      {task.error && <p role="alert">{task.error}</p>}
      {['failed','interrupted'].includes(task.status) && <button className="office-secondary" onClick={()=>void resume()}>Resume assignment</button>}
      {task.stages.map((stage,i)=><details key={i}><summary>{TITLE[stage.role]} · {stage.status} · revision {stage.revision}</summary>
        <pre>{JSON.stringify({output:stage.output,tool_calls:stage.tool_calls,usage:stage.usage},null,2)}</pre>
      </details>)}
      {!!task.reviews.length && <details><summary>Review history</summary><pre>{JSON.stringify(task.reviews,null,2)}</pre></details>}
      {task.deliverable && <section className="deliverable"><h3>{task.deliverable.title}</h3><pre>{task.deliverable.markdown}</pre>
        <button className="office-primary" onClick={()=>{
          const url=URL.createObjectURL(new Blob([task.deliverable!.markdown],{type:'text/markdown'}));
          const a=document.createElement('a');a.href=url;a.download='bureau-recommendation.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
        }}>Download report</button></section>}
    </>}
  </section>:null;
}
