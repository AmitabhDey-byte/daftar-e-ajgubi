import {useEffect,useRef,useState} from 'react';
import type {BureauAudio} from '../audio/bureauAudio';
import type {Line} from './types';
import {readPackets,unpackPcm} from './voiceStream';

const idle={playing:false,duration:0};
const remembered=new Map<string,string>();
const noop=()=>{};

export function useVoice(enabled:boolean,line:Line|null,mixer:BureauAudio){
  const [status,setStatus]=useState(''),[url,setUrl]=useState<string|null>(null);
  const [playback,setPlayback]=useState(idle);
  const replay=useRef(noop);
  useEffect(()=>{
    setPlayback(idle);
    setStatus('');
    setUrl(null);
    replay.current=noop;
    if(!enabled || !line)return;
    const controller=new AbortController(),{signal}=controller;
    const {speaker,emotion}=line;
    const text=line.spoken_text??line.text;
    const key=[speaker,emotion,text].join('\0');
    const baseRate=({ghost:.84,old_man:.94,udo:.86,nalin:.94,brahmadaitya:.89} as Partial<Record<Line['speaker'],number>>)[speaker]??1;
    // Designed voices already get their delivery cues during synthesis.
    const rate=['udo','charu','nalin','brahmadaitya'].includes(speaker)?baseRate:
      baseRate*(emotion==='angry'||emotion==='shaken'?1.08:emotion==='conspiratorial'||emotion==='worried'?.95:1);
    const sources=new Set<AudioBufferSourceNode>();
    let cursor=0,complete=false,heard=false;
    const stop=()=>{
      for(const source of sources){source.onended=null;source.stop();source.disconnect();}
      sources.clear();cursor=0;
    };
    const remember=(path:string)=>{
      if(remembered.size>=128)remembered.delete(remembered.keys().next().value!);
      remembered.set(key,path);
      setUrl(path);
    };
    const play=async()=>{
      const bus=mixer.speechOutput();
      if(!bus)throw Error('No audio device');
      const {context:ctx,output}=bus;
      const enqueue=(buffer:AudioBuffer)=>{
        if(signal.aborted)return;
        const source=ctx.createBufferSource();
        source.buffer=buffer;
        source.playbackRate.value=rate;
        source.connect(output);
        const at=Math.max(ctx.currentTime+.016,cursor);
        cursor=at+buffer.duration/rate;
        sources.add(source);
        source.onended=()=>{
          sources.delete(source);source.disconnect();
          if(!signal.aborted && !sources.size){
            setPlayback(idle);
            if(!complete)setStatus('Preparing the next phrase…');
          }
        };
        source.start(at);
        heard=true;
        setStatus(ctx.state==='running'?'':'Tap to hear');
        setPlayback({playing:true,duration:cursor-ctx.currentTime});
      };
      const load=async(path:string)=>{
        const response=await fetch(path,{signal});
        if(!response.ok)throw Error('Stored voice unavailable');
        const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
        if(signal.aborted)return;
        complete=true;
        remember(path);
        enqueue(buffer);
        replay.current=()=>{void mixer.unlock();stop();enqueue(buffer);};
      };
      const path=remembered.get(key)??line.audio_url;
      if(path){
        try{await load(path);return;}
        catch{if(signal.aborted)return;remembered.delete(key);}
      }
      setStatus('Preparing Bengali speech…');
      const response=await fetch('/api/bureau/voice/stream',{method:'POST',signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({speaker,text,emotion})});
      if(!response.ok||!response.body)throw Error('Speech unavailable');
      for await(const msg of readPackets(response.body)){
        if(signal.aborted)return;
        if(msg.type==='error')throw Error(msg.message);
        if(msg.type==='audio'){enqueue(unpackPcm(ctx,msg));continue;}
        if(msg.type==='ready'){
          if(!heard){await load(msg.url);return;}
          complete=true;
          remember(msg.url);
          setStatus(ctx.state==='running'?'':'Tap to hear');
          replay.current=()=>{
            void mixer.unlock();
            stop();
            void load(msg.url).catch(()=>{if(!signal.aborted)setStatus('Voice unavailable');});
          };
          return;
        }
      }
      throw Error('Incomplete speech');
    };
    void play().catch(()=>{
      if(signal.aborted)return;
      complete=true;
      setStatus('Bengali voice unavailable');
    });
    return ()=>{controller.abort();stop();replay.current=noop;};
  },[enabled,line,mixer]);
  return {status,url,playback,replay:()=>replay.current()};
}
