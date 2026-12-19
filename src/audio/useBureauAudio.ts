import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../game/model';
import { distance, OBJECT_IDS, type Position } from '../game/world';
import type { Line } from '../story/dialogue';
import { BureauAudio } from './bureauAudio';

export function useBureauAudio(state:GameState,visible:boolean,line:Line | undefined) {
  const audio=useRef<BureauAudio | null>(null);
  if (!audio.current) audio.current=new BureauAudio();
  const manager=audio.current;
  const [on,setOn]=useState(false), [volume,setVolume]=useState(.66), [unavailable,setUnavailable]=useState(false);
  const choice=useRef<boolean|null>(null);
  const eventsSeen=useRef(0);
  const previous=useRef<{room:GameState['room'];position:Position;stride:number}|null>(null);
  const lastVoice=useRef<Line | undefined>(undefined);
  const phase=useRef(state.phase);

  useEffect(()=>()=>manager.dispose(),[manager]);
  useEffect(()=>{
    const change=()=>manager.setVisible(visible && !document.hidden);
    change();
    document.addEventListener('visibilitychange',change);
    return ()=>document.removeEventListener('visibilitychange',change);
  },[manager,visible]);
  useEffect(()=>manager.setVolume(volume),[manager,volume]);
  useEffect(()=>{
    manager.update({phase:state.phase,room:state.room,chaos:state.chaos,fan:state.objects.fan.condition==='on',speaking:Boolean(line)});
    if (phase.current!==state.phase) {
      if (state.phase==='hearing') manager.play('hearing');
      if (state.phase==='verdict') manager.play(state.caseFile?.verdict.code==='cleared'?'acquittal':'verdict');
      phase.current=state.phase;
    }
    if (state.phase==='ready') {
      eventsSeen.current=0;
      previous.current=null;
      lastVoice.current=undefined;
    }
    if (state.phase!=='shift') return;
    for (const event of state.eventHistory.slice(eventsSeen.current)) {
      if (event.outcome!=='resolved' || event.room!==state.room) continue;
      const id=OBJECT_IDS.find(item=>item===event.target);
      manager.event(event.type,id?state.objects[id].position.x/7:0);
    }
    eventsSeen.current=state.eventHistory.length;
    const travelled=previous.current?.room===state.room ? distance(previous.current.position,state.player.position) : 0;
    let stride=(previous.current?.stride ?? 0)+(travelled<.8?travelled:0);
    if (stride>=.86) {
      manager.play('footstep',state.player.position.x/8);
      stride=0;
    }
    previous.current={room:state.room,position:state.player.position,stride};
    if (line && line!==lastVoice.current) {
      const pan=line.speaker==='owl_judge'?0:state.characters[line.speaker].position.x/7;
      manager.say(line.speaker,pan);
      lastVoice.current=line;
    }
  },[manager,state,line]);

  const enable=async()=>{
    choice.current=true;
    let ok=false;
    try { ok=await manager.unlock(); } catch { /* Playback is optional. */ }
    if (!choice.current) { manager.setEnabled(false); return; }
    setUnavailable(!ok);
    setOn(ok);
  };
  const toggle=()=>{
    if (on) {
      choice.current=false;
      manager.setEnabled(false);
      setOn(false);
    } else void enable();
  };
  return {
    on,volume,unavailable,toggle,setVolume,
    start:()=>{ if (choice.current===null) void enable(); },
    cue:(item:Line)=>manager.say(item.speaker),
  };
}
