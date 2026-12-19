import { useEffect, useRef, useState } from 'react';
import type { EventRecord, GameState, HearingCase } from '../game/model';
import { exchangeFor, replyFor, roomLabel, type Exchange, type Line, type Speaker } from './dialogue';
import { buildTrial, hearingEvidence } from './trial';

type Context = {
  kind:'room' | 'hearing'; speaker:Speaker; room:string; event:string;
  chaos:number; emotion:Line['emotion']; actions:string[]; recent:string[];
  relationships:{character:string;score:number}[]; evidence:{id:number;note:string}[];
};

async function generate(input:Context,controller:AbortController):Promise<Line[] | null> {
  const timeout=window.setTimeout(()=>controller.abort(),4600);
  try {
    const response=await fetch('/api/dialogue',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:controller.signal,
    });
    if (!response.ok) return null;
    const payload=await response.json();
    return Array.isArray(payload.lines) && payload.lines.length?payload.lines:null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function useHostedSetting() {
  const [available,setAvailable]=useState(false);
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    void fetch('/api/dialogue',{signal:controller.signal}).then(response=>response.ok?response.json():null)
      .then(status=>{if (!controller.signal.aborted) setAvailable(status?.available===true);})
      .catch(()=>{});
    return ()=>controller.abort();
  },[]);
  return {available,enabled,setEnabled};
}

export function useTrialVariations(file:HearingCase|null,enabled:boolean) {
  const [result,setResult]=useState<{file:HearingCase;lines:Line[]}|null>(null);
  useEffect(()=>{
    if (!file || !enabled) return;
    const controller=new AbortController();
    const beats=buildTrial(file);
    const evidence=hearingEvidence(file).sort((a,b)=>b.severity-a.severity || a.id-b.id).slice(0,4);
    void generate({
      kind:'hearing',speaker:'kakkeshwar',room:roomLabel(file.venue),event:'Supplementary witness remarks for the disciplinary hearing.',
      chaos:file.chaos,emotion:'talking',actions:file.actions.filter(action=>action.verb!=='move').slice(-5).map(action=>action.result),
      recent:beats.slice(1).map(beat=>beat.line.text),relationships:[],
      evidence:evidence.map(event=>({id:event.id,note:event.note})),
    },controller).then(lines=>{ if (lines && !controller.signal.aborted) setResult({file,lines}); });
    return ()=>controller.abort();
  },[file,enabled]);
  return enabled && result?.file===file?result.lines:[];
}

function roomContext(state:GameState,event:EventRecord,line:Line,recent:readonly Line[]):Context {
  const character=line.speaker==='owl_judge'?state.characters.nyara:state.characters[line.speaker];
  const actions=state.actionHistory.filter(action=>action.verb!=='move').slice(-5).map(action=>action.result);
  return {
    kind:'room',speaker:line.speaker,room:roomLabel(state.room),event:event.note,chaos:state.chaos,emotion:character.emotion,
    actions,recent:recent.slice(-4).map(item=>item.text),
    relationships:Object.entries(character.relationships).map(([id,score])=>({character:id,score:score ?? 0})),
    evidence:[{id:event.id,note:event.note}],
  };
}

export function useOfficeDialogue(state:GameState,enabled:boolean,visible:boolean) {
  const [current,setCurrent]=useState<(Exchange & {tick:number; room:GameState['room']})|null>(null);
  const seen=useRef(0), recent=useRef<Line[]>([]);
  const request=useRef<AbortController|null>(null);
  const lastHosted=useRef(-30);
  useEffect(()=>{
    if (!enabled || !visible || state.phase!=='shift') {
      request.current?.abort();
      request.current=null;
    }
  },[enabled,visible,state.phase]);
  useEffect(()=>()=>request.current?.abort(),[]);
  useEffect(()=>{
    if (state.phase==='ready') {
      seen.current=0;
      recent.current=[];
      lastHosted.current=-30;
      setCurrent(null);
      return;
    }
    if (!visible || state.phase!=='shift') return;
    const fresh=state.eventHistory.slice(seen.current);
    seen.current=state.eventHistory.length;
    // A just completed interaction outranks background chatter in the same tick.
    const priority=(event:EventRecord)=>event.type==='NPC_ROUTINE'?0:event.instigator==='nyara'?2:1;
    const sorted=fresh.slice().sort((a,b)=>priority(b)-priority(a) || b.id-a.id);
    for (const event of sorted) {
      const next=exchangeFor(event,state,recent.current);
      if (!next) continue;
      const snapshot=recent.current;
      recent.current=[...snapshot,...next.lines].slice(-14);
      setCurrent(previous=>{
        if (event.type==='NPC_ROUTINE' && previous?.room===state.room && state.tick-previous.tick<34) return previous;
        return {...next,tick:state.tick,room:state.room};
      });
      if (enabled && (event.type==='NPC_ADDRESSED' || event.type==='NPC_DISTURBED') && state.tick-lastHosted.current>=26) {
        lastHosted.current=state.tick;
        request.current?.abort();
        const controller=new AbortController();
        request.current=controller;
        void generate(roomContext(state,event,next.lines[0],snapshot),controller).then(lines=>{
          if (!lines || controller.signal.aborted || recent.current.some(item=>item.text.toLowerCase()===lines[0].text.toLowerCase())) return;
          recent.current=[...recent.current,...lines].slice(-14);
          setCurrent(previous=>previous?.id===next.id && previous.lines===next.lines ? {...previous,lines} : previous);
        });
      }
      break;
    }
  },[state,enabled,visible]);
  const local=current?.room===state.room && state.phase==='shift'?current:null;
  const reply=(kind:'ask'|'acknowledge')=>{
    if (!local?.replyTo) return;
    request.current?.abort();
    const lines=replyFor(local.replyTo,kind);
    recent.current=[...recent.current,...lines].slice(-14);
    setCurrent({...local,replyTo:undefined,lines:[...local.lines,...lines].slice(-3),tick:state.tick});
  };
  const read=(line:Line)=>{
    recent.current=[...recent.current,line].slice(-14);
    setCurrent({id:-1,lines:[line],tick:state.tick,room:state.room});
  };
  const line=local?.lines[local.lines.length-1];
  return {exchange:local,reply,read,acting:local && state.tick-local.tick<15?line:undefined};
}
