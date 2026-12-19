import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { names, type Person } from '../Character';
import { OBJECT_IDS, WORLD, prop } from './world';
import { TICK_MS, type ActionRecord, type EventRecord, type HearingCase } from './model';
import { buildTrial, pleaLine, ruling, type Plea } from '../story/trial';
import { type Line } from '../story/dialogue';
import { ScriptLines } from '../story/StoryPanel';
const HearingWorld=lazy(()=>import('../world/HearingWorld'));
import { downloadCertificate } from './certificate';

export type HearingLine = { speaker:'owl_judge' | 'kakkeshwar' | 'cat' | 'hijibijbij' | 'nyara'; text:string };
const speakerName=(id:HearingLine['speaker'])=>id==='owl_judge'?'Owl Judge':names[id];
const timeLabel=(tick:number)=>`${Math.floor(tick*TICK_MS/1000)}s`;
const evidenceText=(event:EventRecord)=>event.outcome==='cancelled'?`${event.note} [withdrawn]`:event.note;

export function EventFeed({events,full=false}:{events:EventRecord[];full?:boolean}) {
  const visible=full ? events : events.filter(event=>event.outcome==='resolved' && event.type!=='OFFICE_CHAOS_INCREASED').slice(-7).reverse();
  return <ol className={`office-feed ${full?'office-feed-full':''}`} aria-label={full?'Event history':'Recent incidents'}>
    {visible.map(event=><li key={event.id}>
      <time>{timeLabel(event.tick)}</time>
      <div><p>{evidenceText(event)}</p>{full && <small>{WORLD[event.room].label}{event.actionId ? ` · Action #${event.actionId}` : ''}{event.parentId ? ` · Follows event #${event.parentId}` : ''}</small>}</div>
      {event.chaosDelta>0 && <b>+{event.chaosDelta}</b>}
    </li>)}
    {!visible.length && <li><p>The incident register is empty.</p></li>}
  </ol>;
}

export function DialogueDisplay({lines}:{lines:readonly HearingLine[]}) {
  if (!lines.length) return null;
  return <ol className="hearing-lines" aria-label="Hearing transcript">
    {lines.map((line,index)=><li key={index}><b>{speakerName(line.speaker)}</b><p>{line.text}</p></li>)}
  </ol>;
}

function targetText(action:ActionRecord) {
  const id=action.target;
  if (!id) return '';
  if (id in WORLD) return WORLD[id as keyof typeof WORLD].label;
  if (id in names) return names[id as Person];
  const object=OBJECT_IDS.find(objectId=>objectId===id);
  return object?prop(object).label:id;
}

function downloadCase(file:HearingCase) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='office-exe-hearing-case.json';
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function Hearing({file,revealed,lines,variations,onVerdict,onReset,onCue}:{
  file:HearingCase;revealed:boolean;lines:readonly HearingLine[];variations:readonly Line[];
  onVerdict:()=>void;onReset:()=>void;onCue:(line:Line)=>void;
}) {
  const [tab,setTab]=useState<'events'|'actions'>('events');
  const [name,setName]=useState('Nyara');
  const [saved,setSaved]=useState('Saving the day report…');
  const session=useRef(crypto.randomUUID());
  useEffect(()=>{
    let alive=true;
    const payload={session_id:session.current,summary:file};
    try{localStorage.setItem('bureau-last-report',JSON.stringify(payload));}catch{}
    void fetch('/api/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
      .then(response=>{if(alive)setSaved(response.ok?'Day report saved in PostgreSQL.':'Day report kept locally. Server save unavailable.');})
      .catch(()=>{if(alive)setSaved('Day report kept locally. Server save unavailable.');});
    return()=>{alive=false;};
  },[file]);
  const [step,setStep]=useState(0);
  const [plea,setPlea]=useState<Plea|null>(null);
  const [testimony,setTestimony]=useState<Line[]>([]);
  const heading=useRef<HTMLHeadingElement>(null);
  const beatHeading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{ heading.current?.focus(); },[revealed]);
  useEffect(()=>{ if (step>0 && !revealed) beatHeading.current?.focus(); },[step,revealed]);
  const trial=buildTrial(file);
  const beat=trial[step];
  const responding=!beat && !revealed;
  const extra=beat && variations.find(line=>line.speaker===beat.line.speaker);
  const currentLines=beat?[beat.line,...(extra?[extra]:[])]:[];
  const advance=()=>{
    setTestimony(previous=>[...previous,...currentLines]);
    const next=trial[step+1];
    if (next) onCue(next.line);
    setStep(step+1);
  };
  const options:readonly [Plea,string][]=[
    ['explain','Explain the instructions'],['concede','Make a statement'],['question','Question the evidence'],
  ];
  const roles = [
    ['Owl Judge','Presiding'],[names.kakkeshwar,'Prosecutor'],[names.cat,'Hostile witness'],
    [names.hijibijbij,'Unreliable witness'],[names.nyara,'Accused'],
  ];
  return <section className="hearing-sheet" aria-labelledby="case-heading">
    <header className="hearing-header">
      <span className="office-kicker">Disciplinary Division</span>
      <h2 id="case-heading" ref={heading} tabIndex={-1}>{revealed?file.verdict.label:'The hearing is in session'}</h2>
      <p>{revealed?file.verdict.consequence:`Nyara’s ${file.durationMs/1000}-second shift is entered into the record.`}</p>
    </header>
    <ul className="hearing-roles" aria-label="Hearing participants">
      {roles.map(([name,role])=><li key={role}><span>{role}</span><b>{name}</b></li>)}
    </ul>
    <Suspense fallback={<div className="hearing-judge"/>}><HearingWorld speaking={revealed || beat?.line.speaker==='owl_judge'}/></Suspense>
    <div className="hearing-body">
      <div>
        <section className="tribunal-transcript" aria-label="Tribunal proceedings">
          <span className="office-kicker">{revealed?'Ruling':responding?'Accused statement':`Testimony ${step+1} / ${trial.length}`}</span>
          <h3 ref={beatHeading} tabIndex={-1}>{revealed?'The bench rules':responding?'Nyara has the floor':beat.label}</h3>
          {revealed && <ScriptLines lines={ruling(file,plea)}/>}
          {beat && !revealed && <ScriptLines lines={currentLines}/>}
          {beat?.evidence && !revealed && <blockquote className="case-exhibit">
            <span className="office-kicker">Exhibit {beat.evidence.id}</span>{beat.evidence.note}
          </blockquote>}
          {responding && !plea && <div className="dialogue-choices">
            {options.map(([id,label])=><button key={id} className="office-secondary" onClick={()=>{setPlea(id);onCue(pleaLine(file,id));}}>{label}</button>)}
          </div>}
          {plea && !revealed && <ScriptLines lines={[pleaLine(file,plea)]}/>}
          {revealed && <details className="bureau-docket">
            <summary>Full transcript</summary>
            <ScriptLines lines={[...testimony,...(plea?[pleaLine(file,plea)]:[]),...ruling(file,plea)]}/>
          </details>}
          {!revealed && <div className="tribunal-actions">
            {beat ? <button className="office-primary" onClick={advance}>
              {step===0?'Hear the prosecution':step===trial.length-1?'Answer the court':'Next witness'}
            </button> : <button className="office-primary" onClick={onVerdict} disabled={!plea}>Hear the verdict</button>}
          </div>}
        </section>
        <p className="office-kicker">Most ridiculous incident</p>
        <p className="hearing-incident">{file.mostRidiculousIncident?.note ?? 'No incident met the bureau’s threshold for absurdity.'}</p>
        <dl className="hearing-facts">
          <div><dt>Office chaos</dt><dd>{file.chaos} / 100</dd></div>
          <div><dt>Productivity</dt><dd>{file.productivity} / 100</dd></div>
          <div><dt>Dispatch docket</dt><dd>{file.objective==='docket_filed'?'Filed':file.objective==='file_docket'?'Unfiled':'At reception'}</dd></div>
          <div><dt>Characters affected</dt><dd>{file.charactersAffected.map(id=>names[id]).join(', ') || 'None recorded'}</dd></div>
          <div><dt>Objects disturbed</dt><dd>{file.objectsDisturbed.map(id=>prop(id).label).join(', ') || 'None recorded'}</dd></div>
          {revealed && <div><dt>Disciplinary score</dt><dd>{file.verdict.score}</dd></div>}
        </dl>
        <DialogueDisplay lines={lines}/>
      </div>
      <div className="hearing-evidence">
        <div className="evidence-tabs" aria-label="Record type">
          <button aria-pressed={tab==='events'} onClick={()=>setTab('events')}>Event history</button>
          <button aria-pressed={tab==='actions'} onClick={()=>setTab('actions')}>Player actions</button>
        </div>
        {tab==='events' ? <EventFeed events={file.events} full/> : <ol className="office-feed office-feed-full">
          {file.actions.map(action=><li key={action.id}><time>{timeLabel(action.tick)}</time><div><p>{action.result}</p><small>{WORLD[action.room].label} · #{action.id} {targetText(action)}</small></div></li>)}
          {!file.actions.length && <li><p>No player actions were recorded.</p></li>}
        </ol>}
        {file.pendingAtBell.length>0 && <p className="pending-evidence">{file.pendingAtBell.length} pending {file.pendingAtBell.length===1?'event was':'events were'} cut short by the bell.</p>}
      </div>
    </div>
    <footer className="hearing-footer">
      <button className="office-secondary" onClick={()=>downloadCase(file)}>Download case JSON</button>
      <small role="status">{saved}</small>
      {revealed && <><label>Certificate name <input aria-label="Certificate name" value={name} maxLength={60} onChange={event=>setName(event.target.value)}/></label>
        <button className="office-secondary" onClick={()=>downloadCertificate(file,name)}>Download certificate</button></>}
      {revealed && <button className="office-primary" onClick={onReset}>Start a new shift</button>}
    </footer>
  </section>;
}
