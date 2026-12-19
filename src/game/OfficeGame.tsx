import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
const OfficeWorld=lazy(()=>import('../world/OfficeWorld'));
import { TaskPanel } from '../workforce/TaskPanel';
import { OFFICERS, useWorkforce } from '../workforce/store';
import { useGameStore } from './store';
import { EffectOverlay, rooms, type Act, type Fx } from '../App';
import { names, type Mood, type Person } from '../Character';
import { createGame, gameReducer } from './engine';
import { EventFeed, Hearing, type HearingLine } from './HearingPanel';
import { SHIFT_TICKS, TICK_MS, type EventType, type GameState, type HearingCase, type Interaction, type Target } from './model';
import { type GameStageInput, type StageMarker } from './stage';
import { NPC_IDS, NPCS, OBJECT_IDS, PEOPLE, WORLD, anchor, point, prop, type Npc, type ObjectId, type RoomId } from './world';
import { useOfficeDialogue, useHostedSetting, useTrialVariations } from '../story/hosted';
import { StoryPanel, Subtitles } from '../story/StoryPanel';
import { useBureauAudio } from '../audio/useBureauAudio';
import './game.css';

const ROOM_ASSETS=Object.fromEntries(rooms.map(room=>[room.id,room]));
const MOTION_KEYS=new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright']);
const OBJECTIVE={
  collect_docket:'Collect the dispatch docket from reception.',
  file_docket:'Take the docket to the Director’s seal.',
  docket_filed:'Dispatch docket filed. Stay out of the incident register until the bell.',
};
const EFFECTS:Partial<Record<EventType,Fx>>={
  FILE_THROWN:'papers',CIRCULAR_TYPED:'papers',ARCHIVE_DISTURBED:'dust',
  FAN_BROKEN:'fall',TELEPHONE_FALLEN:'impact',LAMP_TAPPED:'ghost',
};

function ChaosMeter({value}:{value:number}) {
  const tier=value>=70?'Critical':value>=38?'Disorderly':value>=12?'Restless':'Orderly';
  return <section className={`chaos-meter chaos-${tier.toLowerCase()}`} aria-label="Office chaos">
    <div><span className="office-kicker">Office chaos</span><b>{value}<small> / 100</small></b></div>
    <meter min={0} max={100} low={12} high={65} optimum={0} value={value} aria-label="Office chaos level">{value}%</meter>
    <span>{tier}</span>
  </section>;
}

function statusFor(condition:GameState['objects'][ObjectId]['condition']) {
  return condition==='ready'?'':condition;
}

function listMarkers(state:GameState):StageMarker[] {
  return OBJECT_IDS.flatMap(id=>{
    const def=prop(id), object=state.objects[id];
    if (object.room!==state.room || object.location==='inventory' || object.location==='filed') return [];
    const token=object.location==='floor';
    return [{id,at:token?anchor(object.position.x,.30,object.position.z):def.at,
      label:def.label,state:token?'on floor':statusFor(object.condition),token}];
  });
}

function isObject(target:Target):target is ObjectId {
  return OBJECT_IDS.includes(target as ObjectId);
}

function getPrimary(target:Target | null):Interaction | null {
  if (!target) return null;
  if (!isObject(target)) return {target,verb:'talk'};
  return {target,verb:prop(target).action?.verb ?? 'examine'};
}

function InteractionPanel({target,act,disabled}:{target:Target|null;act:(interaction:Interaction)=>void;disabled:boolean}) {
  if (!target) return <div className="interaction-card"><span className="office-kicker">Inspect the room</span>
    <p>Select a labelled prop or an employee to see what you can do.</p></div>;
  const object=isObject(target)?prop(target):null;
  const person=object?null:target as Npc;
  return <section className="interaction-card" aria-label="Selected interaction">
    <span className="office-kicker">{object?'Bureau property':'Bureau personnel'}</span>
    <h3>{object?.label ?? names[person!]}</h3>
    <p>{object?.detail ?? NPCS[person!].trait}</p>
    <div className="interaction-actions">
      {object?.action && <button className="office-primary" disabled={disabled} onClick={()=>act({target,verb:object.action!.verb})}>{object.action.label}</button>}
      {person && <><button className="office-primary" disabled={disabled} onClick={()=>act({target,verb:'talk'})}>Greet</button>
        <button className="office-secondary" disabled={disabled} onClick={()=>act({target,verb:'disturb'})}>Disturb</button></>}
      <button className="office-secondary" disabled={disabled} onClick={()=>act({target,verb:'examine'})}>Examine</button>
    </div>
  </section>;
}

function Inventory({state,act}:{state:GameState;act:(interaction:Interaction)=>void}) {
  return <section className="inventory-card" aria-label="Nyara’s inventory">
    <h3 className="office-kicker">Inventory <span>{state.player.inventory.length}</span></h3>
    {!state.player.inventory.length && <p>Empty pockets.</p>}
    <ul>{state.player.inventory.map(id=><li key={id}>
      <b>{prop(id).label}</b>
      <div>
        <button className="office-secondary" onClick={()=>act({target:id,verb:'drop'})} aria-label={`Drop ${prop(id).label}`}>Drop</button>
        <button className="office-secondary" onClick={()=>act({target:id,verb:'throw'})} aria-label={`Throw ${prop(id).label}`}>Throw</button>
        {state.room===prop(id).room && <button className="office-secondary" onClick={()=>act({target:id,verb:'return'})} aria-label={`Return ${prop(id).label}`}>Return</button>}
      </div>
    </li>)}</ul>
  </section>;
}

type Props = {
  onStudio:()=>void;
  visible?:boolean;
  onCaseReady?:(file:HearingCase)=>void;
  hearingLines?:readonly HearingLine[];
};

export default function OfficeGame({onStudio,visible=true,onCaseReady,hearingLines=[]}:Props) {
  const state=useGameStore(s=>s.game),dispatch=useGameStore(s=>s.command);
  const panel=useGameStore(s=>s.panel),setPanel=useGameStore(s=>s.setPanel);
  const tasks=useWorkforce(s=>s.tasks);
  const [selected,setSelected]=useState<Target|null>('dispatch_docket');
  const hosted=useHostedSetting();
  const dialogue=useOfficeDialogue(state,hosted.enabled,visible);
  const variations=useTrialVariations(state.caseFile,hosted.enabled && visible);
  const audio=useBureauAudio(state,visible,dialogue.acting);
  const held=useRef(new Set<string>());
  const delivered=useRef<HearingCase|null>(null);
  const dayStarted=useRef(Date.now()/1000),previousPhase=useRef(state.phase);
  const running=state.phase==='shift';
  const markers=useMemo(()=>listMarkers(state),[state]);
  const available=selected && (isObject(selected)?markers.some(marker=>marker.id===selected):state.characters[selected].room===state.room);
  const target=available?selected:null;
  const primary=getPrimary(target);
  const primaryRef=useRef(primary);
  useEffect(()=>{ primaryRef.current=primary; },[primary]);
  useEffect(()=>{
    if(previousPhase.current!==state.phase && state.phase==='shift')dayStarted.current=Date.now()/1000;
    previousPhase.current=state.phase;
    if(state.phase!=='shift')return;
    const orders=tasks.flatMap(task=>task.status==='running' && task.active_role?
      [{id:task.id,role:task.active_role,employee:OFFICERS[task.active_role]}]:[]);
    dispatch({type:'work_orders',orders,received:tasks.filter(task=>['queued','running','revising'].includes(task.status)).map(({id,prompt})=>({id,prompt}))});
    for(const task of tasks)if((task.status==='completed' || task.status==='rejected') && (task.completed_at ?? task.created_at)>=dayStarted.current)
      dispatch({type:'workforce',id:task.id,accepted:task.status==='completed',note:`Director recorded assignment ${task.status}: ${task.prompt.slice(0,100)}`});
  },[tasks,dispatch,state.phase]);
  useEffect(()=>{
    if (!state.caseFile) { delivered.current=null; return; }
    if (onCaseReady && delivered.current!==state.caseFile) {
      delivered.current=state.caseFile;
      onCaseReady(state.caseFile);
    }
  },[state.caseFile,onCaseReady]);

  useEffect(()=>{
    if (!running || !visible) return;
    const keys=held.current;
    const down=(event:KeyboardEvent)=>{
      const key=event.key.toLowerCase();
      if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if(key==='tab' || key==='j'){
        event.preventDefault();
        const current=useGameStore.getState().panel;
        const next=key==='tab'?'tasks':'journal';
        useGameStore.getState().setPanel(current===next?null:next);
        keys.clear();return;
      }
      if(useGameStore.getState().panel)return;
      if(key==='shift')keys.add('shift');
      if (MOTION_KEYS.has(key)) { event.preventDefault(); keys.add(key); }
      if (key==='e' && !event.repeat && primaryRef.current) dispatch({type:'interact',interaction:primaryRef.current});
      if (key==='f' && !event.repeat && primaryRef.current) dispatch({type:'interact',interaction:{verb:'examine',target:primaryRef.current.target}});
    };
    const up=(event:KeyboardEvent)=>{ keys.delete(event.key.toLowerCase()); };
    const clear=()=>keys.clear();
    const pressed=(...options:string[])=>options.some(key=>keys.has(key));
    const timer=window.setInterval(()=>{
      if (document.hidden) return;
      const x=Number(pressed('d','arrowright'))-Number(pressed('a','arrowleft'));
      const z=Number(pressed('s','arrowdown'))-Number(pressed('w','arrowup'));
      const yaw=useGameStore.getState().yaw;
      dispatch({type:'tick',direction:point(x*Math.cos(yaw)+z*Math.sin(yaw),-x*Math.sin(yaw)+z*Math.cos(yaw)),run:pressed('shift')});
    },TICK_MS);
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',clear);
    return ()=>{
      keys.clear();
      window.clearInterval(timer);
      window.removeEventListener('keydown',down);
      window.removeEventListener('keyup',up);
      window.removeEventListener('blur',clear);
    };
  },[running,visible]);

  if (!visible) return null;

  const reset=()=>{ setSelected('dispatch_docket'); dispatch({type:'reset'}); };
  const interact=(interaction:Interaction)=>dispatch({type:'interact',interaction});
  const chooseRoom=(room:RoomId)=>{
    setSelected(null);
    dispatch({type:'travel',room});
  };
  let visualEvent:GameState['eventHistory'][number] | undefined;
  for (let index=state.eventHistory.length-1; index>=0; index--) {
    const event=state.eventHistory[index];
    if (state.tick-event.tick>14) break;
    if (event.room===state.room && event.outcome==='resolved' && EFFECTS[event.type]) { visualEvent=event; break; }
  }
  const room=WORLD[state.room], visualRoom=ROOM_ASSETS[room.asset];
  const moods={} as Record<Person,Mood>, acts={} as Record<Person,Act>;
  const actors={} as GameStageInput['actors'];
  for (const id of PEOPLE) {
    const actor=state.characters[id];
    moods[id]=actor.emotion==='happy'?'amused':actor.emotion;
    acts[id]=actor.action;
    actors[id]={position:actor.position,visible:actor.room===state.room};
  }
  const line=dialogue.acting;
  if (line && line.speaker!=='owl_judge' && actors[line.speaker].visible) {
    const actor=state.characters[line.speaker];
    if (actor.action==='idle' || actor.action==='talk') {
      moods[line.speaker]=line.emotion==='happy'?'amused':line.emotion;
      if (line.animation!=='walk' && line.animation!=='stumble') acts[line.speaker]=line.animation;
    }
  }
  const seconds=Math.max(0,Math.ceil((SHIFT_TICKS-state.tick)*TICK_MS/1000));
  const clock=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  const effect=visualEvent ? EFFECTS[visualEvent.type] ?? null : null;
  const doorsOpen=state.objects.door_7half.condition==='open';

  return <main className="office-game">
    <header className="office-mast">
      <div className="office-emblem" aria-hidden="true">ব</div>
      <div><span className="office-kicker">Calcutta Bureau of Impossible Affairs</span><h1>Office<span>.exe</span></h1></div>
      <div className="office-tools">
        <button className="office-secondary" onClick={()=>setPanel(panel==='tasks'?null:'tasks')}>Tasks · Tab</button>
        <button className="office-secondary" onClick={()=>setPanel(panel==='journal'?null:'journal')}>Journal · J</button>
        {running && <button className="office-secondary" onClick={()=>dispatch({type:'end_day'})}>End workday</button>}
        {hosted.available && <button type="button" className="office-secondary" aria-pressed={hosted.enabled}
          title="Allow Gemini to write short variations using fictional gameplay records"
          onClick={()=>hosted.setEnabled(!hosted.enabled)}>{hosted.enabled?'Hosted dialogue on':'Hosted dialogue off'}</button>}
        <button type="button" className="office-secondary" aria-pressed={audio.on} onClick={audio.toggle}>
          {audio.on?'Sound on':'Sound off'}
        </button>
        {audio.on && <label className="office-volume"><span>Volume</span><input aria-label="Office volume" type="range" min="0" max="1"
          step=".01" value={audio.volume} onChange={event=>audio.setVolume(Number(event.target.value))}/></label>}
        {audio.unavailable && <small role="status">Audio unavailable</small>}
        <button type="button" className="office-secondary office-studio-button" onClick={onStudio}>Art studio</button>
      </div>
    </header>
    <TaskPanel/>
    {state.caseFile ? <Hearing file={state.caseFile} revealed={state.phase==='verdict'} lines={hearingLines} variations={variations}
      onVerdict={()=>dispatch({type:'verdict'})} onReset={reset} onCue={audio.cue}/> : <>
      <section className="shift-header" aria-label="Shift status">
        <div className="shift-objective">
          <span className="office-kicker">Nyara · New recruit</span>
          <h2>{OBJECTIVE[state.objective]}</h2>
        </div>
        <div className={`shift-clock ${seconds<=15?'clock-urgent':''}`}>
          <span className="office-kicker">Workday remaining</span>
          <strong role="timer" aria-live="off">{clock}</strong>
        </div>
        <ChaosMeter value={state.chaos}/>
        <div className="productivity-score"><span className="office-kicker">Productivity</span><b>{state.productivity} / 100</b>
          <small>{state.productivity>=50?(state.chaos>=40?'Dysfunctional miracle':'Efficient office'):(state.chaos>=40?'Complete collapse':'Peaceful avoidance')}</small></div>
      </section>
      <div className="shift-layout">
        <section className="shift-visual">
          <div className="shift-room-heading"><h2>{room.label}</h2>
            <nav aria-label="Adjacent rooms"><span className="office-kicker">Go to</span>
              {room.exits.map(id=><button key={id} className="office-secondary" disabled={!running}
                onClick={()=>chooseRoom(id)}>{WORLD[id].label}</button>)}
            </nav>
          </div>
          <div className="shift-stage" data-room={state.room} data-x={state.player.position.x.toFixed(2)} data-z={state.player.position.z.toFixed(2)}>
            <Suspense fallback={<span className="scene3d-status">Opening the bureau…</span>}><OfficeWorld room={state.room}
              onSelect={id=>{ if (id!=='nyara') setSelected(id); }}
              game={{actors,markers,selected:target,active:running,chaos:state.chaos,
                fanRunning:state.objects.fan.condition==='on',onObject:setSelected,
                onGround:to=>dispatch({type:'move',to})}}/></Suspense>
            <EffectOverlay effect={effect} nonce={visualEvent?.id}/>
            {state.phase==='ready' && <div className="shift-intro">
              <div className="shift-intro-card">
                <p className="office-kicker">Bhootnath Lane · Calcutta · 1924</p>
                <h2>Your first day</h2>
                <p>Walk into the bureau as Nyara. Meet the officers, submit an assignment, or follow the dispatch docket. End the workday to face the Owl Judge.</p>
                <button className="office-primary" onClick={()=>{audio.start();dispatch({type:'start'});}}>Clock in</button>
              </div>
            </div>}
          </div>
          <Subtitles exchange={dialogue.exchange} onReply={dialogue.reply}/>
          <div className="shift-instructions">
            <span><kbd>WASD</kbd> walk · <kbd>Shift</kbd> run · right-drag to look · scroll to zoom.</span>
            <span><kbd>E</kbd> interact · <kbd>F</kbd> inspect · <kbd>Tab</kbd> tasks · <kbd>J</kbd> journal.</span>
            <label>Mouse sensitivity <input aria-label="Mouse sensitivity" type="range" min=".3" max="2" step=".1" defaultValue="1"
              onChange={event=>useGameStore.getState().setSensitivity(Number(event.target.value))}/></label>
          </div>
        </section>
        <aside className="shift-sidebar">
          <InteractionPanel target={target} act={interact} disabled={!running}/>
          <div className="scene-list" aria-label="People and objects in this room">
            {NPC_IDS.filter(id=>state.characters[id].room===state.room).map(id=><button key={id}
              className="office-secondary" aria-pressed={target===id} disabled={!running}
              onClick={()=>setSelected(id)}>{names[id]}</button>)}
            {markers.map(marker=><button key={marker.id} className="office-secondary" aria-pressed={target===marker.id}
              disabled={!running} onClick={()=>setSelected(marker.id)}>{marker.label}{marker.state?` · ${marker.state}`:''}</button>)}
          </div>
          <p className="shift-notice" role="status">{state.notice}</p>
          <Inventory state={state} act={interact}/>
          <StoryPanel state={state} onRead={dialogue.read}/>
        </aside>
      </div>
      <section className={`incident-card ${panel==='journal'?'journal-open':''}`} aria-labelledby="incident-heading">
        <h2 id="incident-heading" className="office-kicker">Incident register</h2>
        <EventFeed events={state.eventHistory}/>
      </section>
    </>}
  </main>;
}
