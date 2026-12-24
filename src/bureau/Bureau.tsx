import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowRight,Compass,Feather,FileText,Maximize,Minimize,MessageCircle,Music2,Phone,Send,Volume2,VolumeX,X} from 'lucide-react';
import {BureauAudio} from '../audio/bureauAudio';
import {connectWorkforce,useWorkforce,type Task} from '../workforce/store';
import {readJsonResponse} from '../api/http';
import {api,bn,CAST,EXITS,LOCATIONS,PHASE,type Actor,type Commission,type Exchange,type Line,type Session,type Snapshot} from './types';
import {useVoice} from './useVoice';
import {incidentDialogue,scenes,type Cue} from './incident';
import './bureau.css';

const INITIAL:Snapshot={room:'street',flow:'waiting',chaos:'quiet',context:'',time:0,next_chaos:0,player:{x:2.7,z:2.8},actors:[]};
const SAMPLE='Research three ways to improve the bureau’s document management and prepare a recommendation report.';

export default function Bureau(){
  const [sessionId]=useState(()=>{const key='bureau-bengali-session';let id=localStorage.getItem(key);if(!id){id=crypto.randomUUID();localStorage.setItem(key,id);}return id;});
  const scareVideo=useRef<HTMLVideoElement>(null);
  const officeScareVideo=useRef<HTMLVideoElement>(null);
  const washroomScareVideo=useRef<HTMLVideoElement>(null);
  const [activeScare,setActiveScare]=useState<'entrance'|'office'|'washroom'|null>(null);
  const scaring=activeScare!==null;
  const [fullscreen,setFullscreen]=useState(!!document.fullscreenElement);
  const iframe=useRef<HTMLIFrameElement>(null),sessionRef=useRef<Session|null>(null),commissionRef=useRef<Commission|null>(null);
  const [session,setSession]=useState<Session|null>(null),[commission,setCommission]=useState<Commission|null>(null);
  const [snapshot,setSnapshot]=useState(INITIAL),[ready,setReady]=useState(false),[entered,setEntered]=useState(false);
  const [panel,setPanel]=useState<'letter'|'chat'|'archive'|'map'|'result'|'telephone'|null>(null),[archiveTab,setArchiveTab]=useState<'letters'|'chat'>('letters');
  const [phoneRecipient,setPhoneRecipient]=useState<Actor>('byakoron'),[phoneQuestion,setPhoneQuestion]=useState('How is my assignment going?'),[transition,setTransition]=useState(false);
  const foley=useRef<BureauAudio|null>(null);if(!foley.current){foley.current=new BureauAudio();foley.current.setEffectsOnly(true);}
  const [assignment,setAssignment]=useState(SAMPLE),[chat,setChat]=useState(''),[chatRecipient,setChatRecipient]=useState<Actor>('byakoron'),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [exchange,setExchange]=useState<Exchange|null>(null),[lineIndex,setLineIndex]=useState(0),[sound,setSound]=useState(true),[thinking,setThinking]=useState(false);
  const [music,setMusic]=useState(()=>localStorage.getItem('bureau-background-music')!=='off');
  const tasks=useWorkforce(s=>s.tasks),[follow,setFollow]=useState(false);
  const stateRef=useRef({entered:false,ready:false,sound:true,busy:false,snapshot:INITIAL}),pendingWelcome=useRef(false),restored=useRef(false),speechVersion=useRef(0);
  const eventChain=useRef(Promise.resolve()),seen=useRef(new Set<string>());
  const line:Line|null=exchange?.lines[lineIndex] ?? null;
  const voice=useVoice(sound && entered && !scaring,thinking?null:line,foley.current);
  stateRef.current={entered,ready,sound,busy,snapshot};commissionRef.current=commission;sessionRef.current=session;
  const send=useCallback((command:Record<string,unknown>)=>iframe.current?.contentWindow?.postMessage({source:'office-shell',command},location.origin),[]);
  useEffect(()=>{if(voice.playback.playing && line)send({type:'speaking',speaker:line.speaker,seconds:voice.playback.duration});},[voice.playback,line,send]);
  const refresh=useCallback(async()=>{const data=await api<Session>('/session/'+sessionId);setSession(data);return data;},[sessionId]);
  const setLetter=useCallback((value:Commission)=>{commissionRef.current=value;setCommission(value);},[]);
  useEffect(connectWorkforce,[]);
  useEffect(()=>{foley.current?.setEnabled(sound && entered && !scaring);},[sound,entered,scaring]);
  useEffect(()=>()=>foley.current?.dispose(),[]);
  useEffect(()=>{
    const sync=()=>setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange',sync);
    return ()=>document.removeEventListener('fullscreenchange',sync);
  },[]);
  useEffect(()=>{void refresh().catch(error=>setError(error.message));},[refresh]);

  const say=useCallback(async(scene:string,userText='',recipient:Actor='byakoron',channel:'face_to_face'|'telephone'='face_to_face')=>{
    const version=++speechVersion.current;setThinking(true);
    try{
      const current=commissionRef.current;
      const result=await api<Exchange>('/dialogue',{session_id:sessionId,request_id:crypto.randomUUID(),scene,
        commission_id:current?.id ?? null,user_text:userText,speaker:recipient,channel});
      if(version===speechVersion.current){setExchange(result);setLineIndex(0);send({type:'speaking',speaker:result.lines[0].speaker,seconds:4.5});}
      void refresh();
    }catch(error){if(version===speechVersion.current)setError(error instanceof Error?error.message:'The bureau connection was lost.');}
    finally{if(version===speechVersion.current)setThinking(false);}
  },[sessionId,send,refresh]);

  const advance=useCallback(async(event:string)=>{
    const current=commissionRef.current;if(!current)return null;
    const next=await api<Commission>('/letters/'+current.id+'/advance',{event});setLetter(next);void refresh();return next;
  },[setLetter,refresh]);

  const showCue=useCallback((cue:Cue|null)=>{
    speechVersion.current++;
    setThinking(false);
    setLineIndex(0);
    const dialogue=cue?incidentDialogue(cue):null;
    setExchange(dialogue);
    if(dialogue)send({type:'speaking',speaker:dialogue.lines[0].speaker,seconds:3});
  },[send]);
  const awaitingOffer=useRef(false);
  const incident=snapshot.incident;
  const hallFight=snapshot.chaos==='fighting' || snapshot.chaos==='ghost';
  const cutaway=!!incident?.scene || hallFight;
  const torment=incident?.scene==='punishment';
  const scoreLevel=torment || snapshot.chaos==='ghost'?0:voice.playback.playing?.075:
    cutaway?.17:snapshot.room==='street'||snapshot.room==='tea_stall'?.37:.28;
  useEffect(()=>{
    foley.current?.setBackgroundMusic(entered && music,scoreLevel);
  },[entered,music,scoreLevel]);
  const active=commission && ['working','courtroom'].includes(commission.phase);
  const offer=active && (commission.incident?.state??'offered')==='offered';
  const canReport=active && !!incident?.can_report;
  const replayVerdict=commission?.incident?.state==='reported';
  const scene=exchange?.scene;
  useEffect(()=>{
    if(!entered || !offer || !awaitingOffer.current || panel || cutaway || incident?.guest || snapshot.chaos!=='quiet')return;
    if(scene==='assigned' && voice.playback.playing)return;
    const timer=window.setTimeout(()=>{
      awaitingOffer.current=false;
      showCue('offer');
    },thinking?8000:scene==='assigned'?(sound && !voice.url?4300:650):250);
    return ()=>clearTimeout(timer);
  },[entered,offer,scene,panel,thinking,cutaway,incident?.guest,showCue,snapshot.chaos,sound,voice.url,voice.playback.playing]);
  const rooftopLine=scene==='caught'?line:null;
  useEffect(()=>{
    if(rooftopLine)send({type:'terrace_beat',index:lineIndex});
  },[rooftopLine,lineIndex,send]);
  const advanceRooftop=useCallback(()=>{
    if(lineIndex>=scenes.caught.length-1){send({type:'terrace_end'});return;}
    setLineIndex(lineIndex+1);
  },[lineIndex,send]);
  useEffect(()=>{
    if(!rooftopLine || voice.playback.playing)return;
    // The voices are pre-rendered. Give each reply a beat of silence and allow
    // more time if the voice service has to generate one again.
    const waitingForVoice=sound && !voice.url && !voice.status.includes('unavailable');
    const delay=waitingForVoice?16000:voice.url?600:2400+rooftopLine.text.length*18;
    const timer=window.setTimeout(advanceRooftop,delay);
    return ()=>clearTimeout(timer);
  },[rooftopLine,voice.playback.playing,voice.url,voice.status,sound,advanceRooftop]);
  useEffect(()=>{
    if(scene!=='chaos' || !exchange || lineIndex>=exchange.lines.length-1 || voice.playback.playing)return;
    const pendingVoice=sound && !voice.url && !voice.status.includes('unavailable');
    const timeout=window.setTimeout(()=>setLineIndex(index=>index===lineIndex?index+1:index),
      pendingVoice?3400:voice.url?390:1900);
    return ()=>clearTimeout(timeout);
  },[scene,exchange,lineIndex,voice.playback.playing,voice.url,voice.status,sound]);
  useEffect(()=>{
    if(entered && sound && canReport)void foley.current?.preparePunishment();
    if(!torment || !entered || !sound)return;
    const audio=foley.current;
    let stopped=false;
    void audio?.unlock().then(ok=>{if(!stopped && ok && stateRef.current.snapshot.incident?.scene==='punishment')
      void audio.startPunishment(stateRef.current.snapshot.incident.elapsed);});
    return ()=>{stopped=true;audio?.stopPunishment();};
  },[entered,sound,canReport,torment]);
  const leaveGuest=()=>{
    if(scene==='caught')send({type:'terrace_end'});
    send({type:'release'});
    showCue(null);
  };
  const choose=async(choice:'pay'|'report')=>{
    if(!commission || busy)return;
    if(incident?.guest!==(choice==='pay'?'mecho_bhoot':'brahmadaitya'))return;
    setBusy(true);setError('');
    try{
      const value=await api<Commission>('/letters/'+commission.id+'/incident',{session_id:sessionId,choice});
      const latest=commissionRef.current;
      setLetter(latest?.id===value.id && latest.phase==='courtroom'?{...latest,incident:value.incident}:value);
      const balance=value.incident?.balance_after;
      if(choice==='pay' && typeof balance==='number')setSession(prev=>prev?{...prev,wallet:balance}:prev);
      showCue(null);
      send({type:'incident',choice});
      await refresh();
    }catch(error){setError(error instanceof Error?error.message:'Please try again.');}
    finally{setBusy(false);}
  };
  const handle=useCallback(async(event:string,data:Record<string,unknown>)=>{
    if(event==='incident'){
      const cue=String(data.cue);
      if(cue==='courier'||cue==='witness')awaitingOffer.current=false;
      if(cue==='terrace_end'){showCue(null);return;}
      if(cue==='verdict')foley.current?.stopPunishment();
      setPanel(null);
      showCue(cue in scenes ? cue as Cue : null);
      return;
    }
    if(event==='shortcut'){
      if(stateRef.current.busy || stateRef.current.snapshot.incident?.scene)return;
      if(data.key==='m' && !stateRef.current.snapshot.incident?.guest)setPanel(value=>value==='map'?null:'map');
      if(data.key==='escape'){send({type:'release'});setPanel(null);send({type:'archive',open:false});send({type:'phone_hang_up'});speechVersion.current++;setThinking(false);setExchange(null);}
      return;
    }
    if(event==='transition'){setTransition(true);return;}
    if(event==='room'){
      setTransition(false);
      setExchange(prev=>prev && (prev.scene==='courier' || (prev.scene==='witness' && data.room!=='washroom') || (prev.scene==='caught' && data.room!=='terrace'))?null:prev);
      return;
    }
    if(event==='notice'){setError(String(data.message));return;}
    if(event==='foley'){foley.current?.play(data.cue as Parameters<BureauAudio['play']>[0]);return;}
    if(event==='tea_ordered'){foley.current?.play('kettle');return;}
    if(event==='tea_served'){void say('tea','','tea_seller');return;}
    if(event==='directory'){setPanel('map');return;}
    if(event==='phone_picked'){setPanel('telephone');setExchange(null);speechVersion.current++;setThinking(false);return;}
    if(event==='phone_connected'){void say('chat',String(data.question),data.recipient as Actor,'telephone');return;}
    if(event==='court_entered' && commissionRef.current?.phase==='courtroom'){setPanel('result');void say('result');return;}
    if(event==='welcome'){
      if(!stateRef.current.entered){pendingWelcome.current=true;return;}
      if(!commissionRef.current || commissionRef.current.phase==='paid'){setPanel('letter');void say('welcome','','old_man');}return;
    }
    if(event==='interact'){
      if(data.target==='old_man' && (!commissionRef.current || commissionRef.current.phase==='paid')){setPanel('letter');void say('welcome','','old_man');}
      else if(data.target!=='old_man' && typeof data.target==='string' && data.target in CAST){setChatRecipient(data.target as Actor);setPanel('chat');void say('chat','',data.target as Actor);}
      else if(data.target==='old_man')void say('received','','old_man');
      return;
    }
    if(event==='wardrobe'){setPanel('archive');void refresh();return;}
    if(event==='letter_taken'){await advance('begin_delivery');void say('received','','old_man');}
    if(event==='letter_delivered')await advance('deliver_letter');
    if(event==='telephone'){await advance('telephone');void say('phone');}
    if(event==='team_assembled'){
      const next=await advance('assembled');
      if(next){awaitingOffer.current=true;send({type:'work_started',incident:'offered'});if(!stateRef.current.snapshot.incident?.scene)void say('assigned');}
    }
    if(event==='chaos'){
      setPanel(null);
      send({type:'phone_hang_up'});
      send({type:'archive',open:false});
      void say('chaos');
    }
    if(event==='ghost')void say('ghost');
    if(event==='back_to_work')void say('returning');
    if(event==='court_ready'){
      const next=await advance('court_ready');
      if(next && stateRef.current.entered && !awaitingOffer.current && !stateRef.current.snapshot.incident?.guest && !stateRef.current.snapshot.incident?.scene && stateRef.current.snapshot.room==='directors_room'){setPanel('result');void say('result');}
    }
  },[advance,say,send,refresh,showCue]);
  const handleRef=useRef(handle);handleRef.current=handle;
  useEffect(()=>{
    const receive=(event:MessageEvent)=>{
      if(event.origin!==location.origin || event.source!==iframe.current?.contentWindow || event.data?.source!=='office-godot')return;
      const payload=event.data.payload;
      if(payload.event==='ready'){setReady(true);send({type:'settings',reduced_motion:matchMedia('(prefers-reduced-motion: reduce)').matches});return;}
      if(payload.event==='snapshot'){setSnapshot(payload.data);return;}
      if(payload.event==='door_crossed' && stateRef.current.entered){
        const {from,to}=payload.data;
        const clip=from==='street' && to==='reception'?scareVideo.current:
          to==='main_hall'?officeScareVideo.current:to==='washroom'?washroomScareVideo.current:null;
        if(clip && [scareVideo,officeScareVideo,washroomScareVideo].every(ref=>ref.current?.paused)){
          clip.currentTime=0;
          clip.muted=!stateRef.current.sound;
          void clip.play().catch(()=>{
            // Autoplay restrictions sometimes allow the picture once it is muted.
            clip.muted=true;
            void clip.play().catch(()=>setActiveScare(null));
          });
        }
        return;
      }
      if(payload.event==='error'){setError('The bureau could not open. Please reload the page.');return;}
      const id=payload.event+':'+String(payload.data.id ?? '')+':'+String(payload.data.duration ?? '');
      if(['letter_taken','letter_delivered','telephone','team_assembled','court_ready'].includes(payload.event)){
        if(seen.current.has(id))return;seen.current.add(id);
      }
      eventChain.current=eventChain.current.then(()=>handleRef.current(payload.event,payload.data)).catch(error=>setError(error.message));
    };
    window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive);
  },[send]);
  useEffect(()=>{
    if(!ready || !session || restored.current)return;restored.current=true;
    const current=session.commissions.find(letter=>letter.phase!=='paid' && letter.phase!=='cancelled');
    if(current){
      setLetter(current);
      const incident=current.incident?.state??'offered';
      awaitingOffer.current=incident==='offered';
      send({type:'restore',id:current.id,phase:current.phase,incident});
    }
  },[ready,session,setLetter,send]);
  useEffect(()=>{
    const current=commission?.task_id?tasks.find(task=>task.id===commission.task_id):null;
    if(current)send({type:'task',status:current.status,role:current.active_role});
  },[tasks,commission?.task_id,send]);
  useEffect(()=>{send({type:'blocked',value:!entered || scaring || busy || (!!panel && panel!=='map') || scene==='witness' || scene==='courier'});},[entered,panel,ready,send,busy,scene,scaring]);
  useEffect(()=>{
    const keys:Record<string,boolean>={};
    const down=(event:KeyboardEvent)=>{
      if(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)return;
      if(stateRef.current.busy || stateRef.current.snapshot.incident?.scene)return;
      const key=event.key.toLowerCase();
      if(['w','a','s','d','shift'].includes(key)){event.preventDefault();keys[key]=true;send({type:'keys',keys});}
      if(key==='e' && !event.repeat){event.preventDefault();send({type:'interact'});}
      if(key==='escape'){send({type:'release'});setPanel(null);send({type:'archive',open:false});send({type:'phone_hang_up'});speechVersion.current++;setThinking(false);setExchange(null);}
      if(key==='m' && !stateRef.current.snapshot.incident?.guest){event.preventDefault();setPanel(value=>value==='map'?null:'map');}
    };
    const up=(event:KeyboardEvent)=>{delete keys[event.key.toLowerCase()];send({type:'keys',keys});};
    const blur=()=>{for(const key of Object.keys(keys))delete keys[key];send({type:'keys',keys});};
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);};
  },[send]);

  const enter=()=>{setEntered(true);if(sound)void foley.current?.unlock();send({type:'entered'});send({type:'focus'});if(pendingWelcome.current && !commissionRef.current){pendingWelcome.current=false;setPanel('letter');void say('welcome','','old_man');}};
  const submit=async()=>{
    setBusy(true);setError('');
    try{const value=await api<Commission>('/letters',{session_id:sessionId,prompt:assignment});setLetter(value);setPanel(null);send({type:'letter',id:value.id});}
    catch(error){setError(error instanceof Error?error.message:'The letter could not be handed over.');}finally{setBusy(false);}
  };
  const pay=async()=>{
    setBusy(true);setError('');try{const value=await advance('pay');if(value){send({type:'paid'});void say('paid');}}
    catch(error){setError(error instanceof Error?error.message:'The receipt could not be issued.');}finally{setBusy(false);}
  };
  const close=()=>{if(panel==='telephone'){send({type:'phone_hang_up'});speechVersion.current++;setThinking(false);setExchange(null);}setPanel(null);send({type:'archive',open:false});send({type:'focus'});};
  const task=commission?.task_id?tasks.find(task=>task.id===commission.task_id):null;
  const [resuming,setResuming]=useState(false);
  const retryable=task?.status==='failed' || task?.status==='interrupted';
  const taskProblem=task && (retryable || task.status==='rejected')?task.error:null;
  const resumeTask=async()=>{
    if(!task || !retryable || resuming)return;
    setResuming(true);
    setError('');
    try{
      const reply=await fetch('/api/tasks/'+task.id+'/resume',{method:'POST'});
      const updated=await readJsonResponse<Task>(reply,'Could not resume the assignment.');
      const store=useWorkforce.getState();
      store.update(store.tasks.map(current=>current.id===updated.id && (current.updated_at??0)<=(updated.updated_at??0)?updated:current));
    }catch(error){
      setError(error instanceof Error?error.message:'Could not reach the office service.');
    }finally{setResuming(false);}
  };
  const objective=incident?.missed?'Only a dripping tap. Leave and try the washroom again.':snapshot.chaos==='fighting'?'Another argument. Best stand back.':snapshot.chaos==='ghost'?'Someone is speaking through the fog…':snapshot.tea?.state==='serving'?'Haripada is pouring your tea…':snapshot.walking_to?'Walking to '+LOCATIONS[snapshot.walking_to]+'…':commission?PHASE[commission.phase]:snapshot.room==='street'?'Enter the bureau through the front door.':'Meet the Old Man and tell him what you need.';
  const action=snapshot.context_label || (snapshot.context==='wardrobe'?'Open the correspondence wardrobe':snapshot.context in CAST?CAST[snapshot.context as Actor]+' · Talk':'');
  const download=(letter:Commission)=>{
    if(!letter.deliverable)return;const url=URL.createObjectURL(new Blob([letter.deliverable.markdown],{type:'text/markdown;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='bureau-result.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };

  return <main className="bangla-bureau" lang="en" data-engine="godot" data-chaos={snapshot.chaos} data-scene={incident?.scene||'free'} data-flow={snapshot.flow} data-room={snapshot.room}>
    <iframe ref={iframe} className="bureau-world" src="/godot/index.html" title="The 3D bureau" allow="autoplay; fullscreen"/>
    <div className="bureau-vignette" aria-hidden="true"/>
    <div className={`bureau-door-fade ${transition?'is-crossing':''}`} aria-hidden="true"/>
    <video ref={scareVideo} data-scare="entrance" className={`bureau-jumpscare ${activeScare==='entrance'?'is-playing':''}`}
      src="/audio/door-jumpscare.mp4?v=4" preload="auto" playsInline muted={!sound} aria-hidden="true"
      onPlaying={()=>setActiveScare('entrance')} onEnded={()=>setActiveScare(value=>value==='entrance'?null:value)}
      onError={()=>setActiveScare(value=>value==='entrance'?null:value)}/>
    <video ref={officeScareVideo} data-scare="office" className={`bureau-jumpscare ${activeScare==='office'?'is-playing':''}`}
      src="/audio/office-door-jumpscare.mp4" preload="auto" playsInline muted={!sound} aria-hidden="true"
      onPlaying={()=>setActiveScare('office')} onEnded={()=>setActiveScare(value=>value==='office'?null:value)}
      onError={()=>setActiveScare(value=>value==='office'?null:value)}/>
    <video ref={washroomScareVideo} data-scare="washroom" className={`bureau-jumpscare ${activeScare==='washroom'?'is-playing':''}`}
      src="/audio/washroom-door-jumpscare.mp4" preload="auto" playsInline muted={!sound} aria-hidden="true"
      onPlaying={()=>setActiveScare('washroom')} onEnded={()=>setActiveScare(value=>value==='washroom'?null:value)}
      onError={()=>setActiveScare(value=>value==='washroom'?null:value)}/>
    <header className="bureau-mast"><a className="bureau-brand" href="/" aria-label="Daftar-e-Ajgubi"><span className="bureau-seal">ব</span><span><small>CALCUTTA · EST. 1897</small><strong>Daftar-e-Ajgubi</strong></span></a>
      <div className="bureau-utilities"><span className="bureau-purse" title="Fictional game currency only">Rs. {bn(session?.wallet ?? 100)} <small>play rupees</small></span>
        {document.fullscreenEnabled && <button className="bureau-icon bureau-projector" aria-label={fullscreen?'Exit fullscreen':'Fullscreen'}
          title={fullscreen?'Exit fullscreen':'Fullscreen'} onClick={()=>{
            const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
            void action.catch(()=>setError('Use your browser’s fullscreen shortcut for the projector.'));
          }}>{fullscreen?<Minimize size={18}/>:<Maximize size={18}/>}</button>}
        <button className="bureau-icon bureau-music-toggle" aria-label={music?'Mute background music':'Enable background music'} aria-pressed={music}
          title={music?'Mute background music':'Enable background music'} onClick={()=>{
            localStorage.setItem('bureau-background-music',music?'off':'on');
            setMusic(!music);
          }}><Music2 size={18}/></button>
        <button className="bureau-icon" aria-label={sound?'Mute voices':'Enable voices'} aria-pressed={sound} onClick={()=>{if(!sound && entered)void foley.current?.unlock();setSound(value=>!value);}}>{sound?<Volume2/>:<VolumeX/>}</button>
      </div>
    </header>
    {entered && torment && <div className="bureau-tempest" onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={e=>{if(e.buttons&1)send({type:'stroke',pixels:Math.hypot(e.movementX,e.movementY)});}}>
      <div className="tempest-caption">
        <span>{(incident?.force??0)>.72?'Carbon copies everywhere!':'Brahmadaitya’s verdict'}</span>
        <strong>Hold and sweep the mouse to whip up the files</strong>
        <meter min={0} max={1} value={incident?.force??0} aria-label="Whirlwind strength"/>
      </div>
    </div>}
    {entered && !cutaway && <>
      <div className="bureau-location"><Compass size={16}/><span>{LOCATIONS[snapshot.room]}</span></div>
      <aside className="bureau-objective"><span className="bureau-eyebrow">NYARA · THAT IS YOU</span><p>{resuming?'Resuming the assignment…':taskProblem || objective}</p>
        {commission?.phase==='carrying' && <button onClick={()=>{setFollow(!follow);send({type:'follow',value:!follow});}}>{follow?'Following the Old Man':'Follow the letter'} <ArrowRight size={15}/></button>}
        {!commission && snapshot.room==='street' && !snapshot.walking_to && <button onClick={()=>send({type:'travel',room:'reception'})}>Walk to the front door <ArrowRight size={15}/></button>}
        {commission?.phase==='courtroom' && !incident?.guest && <button onClick={()=>{if(snapshot.room==='directors_room'){setPanel('result');void say('result');}else send({type:'attend_court'});}}>Attend the court <ArrowRight size={15}/></button>}
        {offer && !incident?.guest && snapshot.chaos==='quiet' && scene!=='offer' && <button onClick={()=>{awaitingOffer.current=false;showCue('offer');}}>Udo’s two-rupee offer <ArrowRight size={15}/></button>}
        {canReport && !incident?.guest && snapshot.room!=='washroom' && scene!=='offer' && !snapshot.walking_to && <button onClick={()=>send({type:'washroom'})}>Visit the washroom upstairs <ArrowRight size={15}/></button>}
        {retryable && <button disabled={resuming} onClick={()=>void resumeTask()}>{resuming?'Resuming…':'Resume the assignment'}</button>}
      </aside>
      {action && !panel && !incident?.guest && <button className="bureau-interact" onClick={()=>send({type:'interact'})}><kbd>E</kbd>{action}<ArrowRight size={17}/></button>}
      <footer className="bureau-controls"><span><kbd>W A S D</kbd> move <i/> <kbd>Shift</kbd> run <i/> right-drag to look</span>
        <button disabled={!!incident?.guest} onClick={()=>setPanel(panel==='map'?null:'map')}><Compass size={17}/>Locations <kbd>M</kbd></button></footer>
    </>}
    {!entered && <section className="bureau-entry"><div className="bureau-entry-paper"><span className="bureau-eyebrow">17 BHOOTNATH LANE · CALCUTTA · 1924</span><h1>One letter.<br/><em>Endless trouble.</em></h1>
      <p>You are Nyara, standing in Bhootnath Lane.<br/>Walk through the bureau’s front door to meet the Old Man.<br/>Byakoron Singh awaits your assignment inside.</p>
      <button className="bureau-primary" disabled={!ready} onClick={enter}>{ready?'Begin the day':'Unlocking the bureau…'}<ArrowRight size={19}/></button><small>The impossible is our everyday business.</small></div></section>}
    {entered && (line || thinking) && (!panel || panel==='map') && <section className="bureau-dialogue" aria-label="Conversation" aria-live="polite">
      <div className="dialogue-speaker"><span className="speaker-emblem">{line?CAST[line.speaker].slice(0,1):'…'}</span><span><b>{line?CAST[line.speaker]:'One moment…'}</b><small>{exchange?.source==='bank'?'Local dialogue · Bengali voice':exchange?.source==='gemini'?'AI dialogue · Bengali voice':exchange?.source==='scripted'?'Office script · Bengali voice':''}</small></span>
        {voice.url && <button className="bureau-icon" aria-label="Hear again" onClick={voice.replay}><Volume2 size={18}/></button>}
        <button className="bureau-icon" aria-label="Dismiss dialogue" disabled={busy} onClick={leaveGuest}><X size={17}/></button></div>
      <p>{thinking?'Thinking…':line?.text}</p>
      {!thinking && scene==='offer' && offer && snapshot.chaos==='quiet' && <div className="incident-choices">
        <button onClick={()=>send({type:'summon'})}>Call Mechho Bhoot</button>
        {snapshot.room!=='washroom' && <button onClick={()=>{showCue(null);send({type:'washroom'});}}>Go to the washroom</button>}
        <button onClick={leaveGuest}>Ignore Udo</button>
      </div>}
      {scene==='courier' && offer && <div className="incident-choices">
        <button disabled={busy || incident?.guest!=='mecho_bhoot'} onClick={()=>void choose('pay')}>Slip him Rs. 2</button>
        <button disabled={busy} onClick={leaveGuest}>Keep the money</button>
      </div>}
      {scene==='witness' && canReport && <div className="incident-choices">
        <button disabled={busy || incident?.guest!=='brahmadaitya'} onClick={()=>void choose('report')}>{replayVerdict?'Replay Brahmadaitya’s verdict':'Tell him about Udo’s bribe'}</button>
        <button disabled={busy} onClick={leaveGuest}>Say nothing</button>
      </div>}
      <div className="dialogue-foot"><small>{voice.status}</small>{scene==='caught'?<button onClick={advanceRooftop}>{lineIndex<scenes.caught.length-1?'Continue':'Back to the roof'}<ArrowRight size={16}/></button>:exchange && lineIndex<exchange.lines.length-1 && <button onClick={()=>{const index=lineIndex+1;setLineIndex(index);send({type:'speaking',speaker:exchange.lines[index].speaker,seconds:4});}}>Continue<ArrowRight size={16}/></button>}</div>
    </section>}
    {panel==='map' && <section className="bureau-map" aria-label="Connected locations"><header><span className="bureau-eyebrow">DOORS FROM {LOCATIONS[snapshot.room].toUpperCase()}</span><button className="bureau-icon" onClick={close} aria-label="Close locations"><X/></button></header>
      <p className="directory-hint">Choose a door to walk there. WASD takes back control.</p>
      {EXITS[snapshot.room].map(id=><button key={id} onClick={()=>{send({type:'travel',room:id});close();}} aria-label={'Walk to '+LOCATIONS[id]}><span>{LOCATIONS[id]}</span><ArrowRight size={18}/></button>)}
    </section>}
    {entered && panel && panel!=='map' && <div className="bureau-sheet-backdrop"><section className={`bureau-sheet sheet-${panel}`} role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <header><div><span className="bureau-eyebrow">{panel==='archive'?'Kakkeshwar’s correspondence wardrobe':panel==='result'?'THE OFFICE COURT':panel==='telephone'?'BUREAU EXCHANGE · INTERNAL LINES':'RECEIVING DESK'}</span><h2 id="sheet-title">{panel==='letter'?'Your assignment letter':panel==='chat'?'Speak to '+CAST[chatRecipient]:panel==='archive'?'Letters & correspondence':panel==='telephone'?'Office telephone':'Your assignment is complete'}</h2></div><button className="bureau-icon" onClick={close} aria-label={panel==='telephone'?'Hang up telephone':'Close this page'}><X/></button></header>
      {panel!=='archive' && (line || thinking) && <aside className="sheet-conversation" aria-live="polite"><b>{line?CAST[line.speaker]:'Thinking…'}</b><p>{thinking?'One moment…':line?.text}</p><small>{voice.status || (exchange?.source==='bank'?'Local dialogue · Bengali voice':exchange?.source==='gemini'?'AI dialogue · Bengali voice':'Office script · Bengali voice')}</small>{voice.url && <button className="bureau-icon" aria-label="Hear again" onClick={voice.replay}><Volume2 size={18}/></button>}</aside>}
      {panel==='letter' && <form onSubmit={event=>{event.preventDefault();void submit();}}><p className="letter-address">To Byakoron Singh, B.A.<br/>Director, Bureau of Impossible Affairs</p><label htmlFor="nyara-assignment">Sir, I would like you to—</label><textarea id="nyara-assignment" value={assignment} onChange={event=>setAssignment(event.target.value)} minLength={8} maxLength={2200} rows={5} required/>
        <div className="letter-signature">Yours, Nyara <Feather size={20}/></div><button type="submit" className="bureau-primary" disabled={busy}>{busy?'Sealing your letter…':'Hand the letter to the Old Man'}<Send size={18}/></button></form>}
      {panel==='chat' && <form onSubmit={event=>{event.preventDefault();if(chat.trim()){void say('chat',chat,chatRecipient);setChat('');}}}><label htmlFor="director-chat">What would you like to ask {CAST[chatRecipient]}?</label><textarea id="director-chat" value={chat} onChange={event=>setChat(event.target.value)} maxLength={1400} rows={4} required/><button className="bureau-primary" type="submit" disabled={thinking}>Send message<MessageCircle size={18}/></button></form>}
      {panel==='telephone' && <form onSubmit={event=>{event.preventDefault();setExchange(null);speechVersion.current++;setThinking(false);send({type:'phone_call',recipient:phoneRecipient,question:phoneQuestion});}}><p className="telephone-status" role="status">{snapshot.phone?.state==='ringing'?'Ringing '+CAST[phoneRecipient]+'…':snapshot.phone?.state==='connected'?'Connected to '+CAST[(snapshot.phone.callee || phoneRecipient) as Actor]:'Receiver lifted. Choose an extension.'}</p><div className="telephone-directory">{(['byakoron','budho','hijibijbij','udo','kakkeshwar'] as Actor[]).map((id,index)=><button type="button" key={id} aria-pressed={phoneRecipient===id} onClick={()=>setPhoneRecipient(id)} disabled={snapshot.phone?.state==='ringing' || thinking}><span>0{index+1}</span>{CAST[id]}</button>)}</div><label htmlFor="telephone-message">What would you like to ask?</label><textarea id="telephone-message" rows={2} maxLength={1400} value={phoneQuestion} onChange={event=>setPhoneQuestion(event.target.value)} required/><button className="bureau-primary" type="submit" disabled={thinking || snapshot.phone?.state==='ringing'}><Phone size={18}/>{snapshot.phone?.state==='ringing'?'Dialling…':'Call '+CAST[phoneRecipient]}</button><button className="bureau-secondary" type="button" onClick={close}>Hang up</button></form>}
      {panel==='archive' && <><nav className="bureau-tabs"><button aria-pressed={archiveTab==='letters'} onClick={()=>setArchiveTab('letters')}><FileText size={17}/>Assignments</button><button aria-pressed={archiveTab==='chat'} onClick={()=>setArchiveTab('chat')}><MessageCircle size={17}/>Director correspondence</button></nav>
        <div className="archive-content">{archiveTab==='letters'?<>{session?.commissions.length?session.commissions.map(item=><article className="archive-letter" key={item.id}><small>LETTER {item.id.slice(0,8)} · {PHASE[item.phase] ?? item.phase}</small><p>{item.prompt}</p>{item.deliverable && <button onClick={()=>download(item)}>Download the result<ArrowRight size={15}/></button>}{item.receipt && <span className="receipt-stamp">{bn(item.receipt.amount)} play rupees · RECEIVED</span>}</article>):<p>No assignments have been filed yet.</p>}</>:<>{session?.conversations.filter(row=>row.document.recipient==='byakoron' || row.document.lines.some(line=>line.speaker==='byakoron')).map(({document:item})=><article className="archive-chat" key={item.id}>{item.user_text && <p><b>Nyara · You</b>{item.user_text}</p>}{item.lines.filter(line=>line.speaker==='byakoron').map((line,i)=><p key={i}><b>Byakoron Singh</b>{line.text}</p>)}</article>)}<button className="bureau-secondary" onClick={()=>setPanel('chat')}>Write to the Director<MessageCircle size={17}/></button></>}</div></>}
      {panel==='result' && commission && <><div className="court-result"><span className="receipt-stamp">QUALITY CHECKED</span><h3>{commission.deliverable?.title}</h3><pre>{commission.deliverable?.markdown}</pre></div><div className="court-payment"><p>{commission.phase==='paid'?'Settled. Your receipt is filed in the wardrobe.':'Here is your result. The bureau requests five play rupees.'}</p>{commission.phase!=='paid'?<button className="bureau-primary" onClick={()=>void pay()} disabled={busy}>Pay 5 play rupees<ArrowRight size={18}/></button>:<button className="bureau-primary" onClick={()=>download(commission)}>Download your result<FileText size={18}/></button>}<small>Fictional currency. No real payment.</small></div></>}
      {error && <p className="bureau-form-error" role="alert">{error}<button onClick={()=>setError('')}>Dismiss</button></p>}
    </section></div>}
    {error && !panel && <div className="bureau-toast" role="alert">{error}<button className="bureau-icon" onClick={()=>setError('')} aria-label="Dismiss message"><X size={16}/></button></div>}
    <a className="bureau-legacy" href="/?legacy=1">Original prototype</a>
  </main>;
}
