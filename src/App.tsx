import { useEffect, useState } from 'react';
import { Character, names, type Mood, type Person } from './Character';
import Scene3D from './Scene3D';
import './styles.css';
const cast:Person[]=['cat','kakkeshwar','hijibijbij','udo','budho','nyara'];
const moods:Mood[]=['idle','talking','angry','surprised','amused'];
export type Act=import('./game/model').Animation|'enter'|'exit';
export type Fx='papers'|'shake'|'dust'|'impact'|'ghost'|'spotlight'|'fall'|'entrance';
export type Room={id:string;name:string;detail:string;image:string;kind:string;area:'Neighbourhood'|'Bureau'};
export const rooms:Room[]=[
 {id:'exterior',name:'17, Bhootnath Lane',detail:'OFF PARK STREET · CALCUTTA · 1924',image:'/assets/building/bureau-exterior.jpg',kind:'exterior',area:'Neighbourhood'},
 {id:'side-lane',name:'The Side Lane',detail:'BHOOTHNATH LANE · AFTER THE TRAM',image:'/assets/street/side-lane.jpg',kind:'side-lane',area:'Neighbourhood'},
 {id:'tea-stall',name:'The Tea Stall',detail:'ONE CUP OF TEA · THREE IMPOSSIBLE ACCOUNTS',image:'/assets/street/tea-stall.jpg',kind:'tea-stall',area:'Neighbourhood'},
 {id:'reception',name:'Main Reception',detail:'GROUND FLOOR · PLEASE TAKE A NUMBER',image:'/assets/office/reception/reception.jpg',kind:'reception',area:'Bureau'},
 {id:'main-hall',name:'Main Office Hall',detail:'ROOM 03 · THE IMPROBABLE AFFAIRS BUREAU',image:'/assets/office/main-hall/main-hall.jpg',kind:'main-hall',area:'Bureau'},
 {id:'accounting',name:"Kakkeshwar's Accounting Room",detail:'ACCOUNTS · AGE 26 · VALUE OF A CAT?',image:'/assets/office/accounting/accounting.jpg',kind:'accounting',area:'Bureau'},
 {id:'archive',name:'Records Archive',detail:'SUB-BASEMENT · FILES NOT YET BORN',image:'/assets/office/archive/archive.jpg',kind:'archive',area:'Bureau'},
 {id:'director',name:"Director's Chamber",detail:'THE DIRECTOR IS CURRENTLY A CERTIFICATE',image:'/assets/office/directors-room/directors-room.jpg',kind:'director',area:'Bureau'},
 {id:'corridor',name:'Corridor & Staircase',detail:'SECOND FLOOR · DOOR 7½',image:'/assets/office/corridor/corridor.jpg',kind:'corridor',area:'Bureau'},
];
const moodLabel:Record<Mood,string>={idle:'Idle',talking:'Talking',angry:'Angry',surprised:'Surprised',amused:'Amused'};
const acts:Act[]=['idle','walk','talk','argue','laugh','stumble','enter','exit','react'];
const actLabel:Record<string,string>={idle:'Idle',walk:'Walk',talk:'Talk',argue:'Argue',laugh:'Laugh',stumble:'Stumble',enter:'Enter',exit:'Exit',react:'React'};
const fxList:Fx[]=['papers','shake','dust','impact','ghost','spotlight','fall','entrance'];
const fxLabel:Record<Fx,string>={papers:'Paper burst',shake:'Screen shake',dust:'Dust cloud',impact:'Impact',ghost:'Ghostly glimpse',spotlight:'Spotlight',fall:'Falling object',entrance:'Entrance cue'};
export function RoomProps({kind,onDoor}:{kind:string;onDoor:()=>void}){
 return <div className={`room-props props-${kind}`}>
  {kind==='exterior'&&<img className="painted-prop prop-street-lamp" src="/assets/props/street-lamp.webp" alt="" aria-hidden="true"/>}
  {kind==='archive'&&<img className="painted-prop prop-archive-cabinet" src="/assets/props/archive-cabinet.webp" alt="" aria-hidden="true"/>}
  {kind==='reception'&&<div className="door-button"><button onClick={onDoor}>OPEN / CLOSE DOOR</button></div>}
  {kind==='corridor'&&<div className="door-button corridor-door"><button onClick={onDoor}>OPEN / CLOSE DOOR</button></div>}
 </div>
}
export function EffectOverlay({effect,nonce=0}:{effect:Fx|null;nonce?:number}){if(!effect)return null;return <div key={nonce} className={`effect-overlay fx-${effect}`} aria-hidden="true"><span className="fx-glyph">{effect==='papers'?'▤':effect==='impact'?'✷':effect==='ghost'?'◌':effect==='fall'?'▣':effect==='entrance'?'↗':''}</span><i/><i/><i/><b/></div>}
export default function App(){
 const [place,setPlace]=useState('exterior');const [active,setActive]=useState<Person>('cat');
 const [mood,setMood]=useState<Record<Person,Mood>>({cat:'idle',kakkeshwar:'talking',hijibijbij:'amused',udo:'angry',budho:'surprised',nyara:'talking'});
 const [act,setAct]=useState<Record<Person,Act>>({cat:'idle',kakkeshwar:'idle',hijibijbij:'laugh',udo:'argue',budho:'argue',nyara:'talk'});
 const [motion,setMotion]=useState(true);const [doorOpen,setDoorOpen]=useState(false);const [effect,setEffect]=useState<{name:Fx;nonce:number}|null>(null);
 useEffect(()=>{if(!effect)return;const timer=window.setTimeout(()=>setEffect(null),1800);return()=>window.clearTimeout(timer)},[effect]);
 const current=rooms.find(r=>r.id===place)!;const fire=(name:Fx)=>setEffect(v=>({name,nonce:(v?.nonce??0)+1}));
 return <main className="atelier">
  <header className="masthead"><div className="bureau-mark"><span>ব</span><i>●</i></div><div className="mast-title"><p>CALCUTTA BUREAU OF · ESTABLISHED 1897</p><h1>Impossible <em>Affairs</em></h1><small>দপ্তর-এ-আজগুবি</small></div><div className="mast-stamp"><span>VISUAL DEPARTMENT</span><b>CAL · 1924</b><small>17 BHOOTNATH LANE</small></div></header>
  <nav className="world-nav" aria-label="World locations">{(['Neighbourhood','Bureau'] as const).map(area=><div className="nav-group" key={area}><label>{area}</label>{rooms.filter(r=>r.area===area).map((r,i)=><button id={`location-${r.id}`} key={r.id} className={place===r.id?'loc-active':''} onClick={()=>{setPlace(r.id);setDoorOpen(false)}}><span>{String(i+1).padStart(2,'0')}</span>{r.name}</button>)}</div>)}</nav>
  <section id={`scene-${current.id}`} className={`scene-frame scene-${current.kind} ${effect?.name==='shake'?'scene-shaking':''} ${doorOpen?'door-is-open':''}`}>
   <div className="scene">
    <Scene3D room={current} moods={mood} acts={act} motion={motion} doorOpen={doorOpen} effect={effect?.name??null} onSelect={setActive} onDoor={()=>setDoorOpen(v=>!v)}/>
    <EffectOverlay effect={effect?.name??null} nonce={effect?.nonce}/><div className="scene-ident"><span>{current.detail}</span><b>{current.name}</b></div><div className="scene-counter">FIG. {String(rooms.findIndex(r=>r.id===place)+1).padStart(2,'0')} <i>/</i> {String(rooms.length).padStart(2,'0')}</div>
   </div>
  </section>
   <section className="director-console"><div className="cast-column"><div className="console-heading"><span>THE PECULIAR PERSONNEL</span><small>Select one to direct</small></div><div className="cast-grid">{cast.map(id=><button id={`actor-${id}`} key={id} className={`cast-tile ${active===id?'cast-current':''}`} onClick={()=>setActive(id)}><span className="cast-portrait"><Character id={id} mood={mood[id]}/></span><span className="cast-copy"><b>{names[id]}</b><small>{moodLabel[mood[id]]} · {actLabel[act[id]]}</small></span><i/></button>)}</div></div>
   <div className="acting-column"><div className="console-heading"><span>DIRECT THE MOMENT</span><small>{names[active]}</small></div><div className="control-group"><label>EXPRESSION</label><div className="choice-row">{moods.map(m=><button data-mood={m} key={m} className={mood[active]===m?'choice-active':''} onClick={()=>setMood(s=>({...s,[active]:m}))}>{moodLabel[m]}</button>)}</div></div><div className="control-group movement"><label>CHARACTER ACTION</label><div className="choice-row">{acts.map(a=><button data-act={a} key={a} className={act[active]===a?'choice-active':''} onClick={()=>setAct(s=>({...s,[active]:a}))}>{actLabel[a]}</button>)}</div></div><div className="ambience"><span><b>Ambient motion</b><small>Dust · air · quiet movement</small></span><button aria-label="Toggle atmosphere" className={`switch ${motion?'switch-on':''}`} onClick={()=>setMotion(v=>!v)}><i/></button></div></div>
  </section>
  <section className="fx-console"><div className="console-heading"><span>UNAUTHORIZED OCCURRENCES</span><small>Trigger a visual effect</small></div><div className="fx-buttons">{fxList.map(f=><button data-effect={f} key={f} onClick={()=>fire(f)} className={effect?.name===f?'fx-active':''}><i>{f==='papers'?'▤':f==='shake'?'〰':f==='dust'?'⁙':f==='impact'?'✷':f==='ghost'?'◌':f==='spotlight'?'◉':f==='fall'?'▣':'↗'}</i>{fxLabel[f]}</button>)}</div></section>
  <footer className="colophon"><span>যাহা অসম্ভব, তাহাই আমাদের দৈনন্দিন কার্য।</span><span>NOTHING IS WHERE IT WAS EXPECTED TO BE</span></footer>
  <style>{`.scene-frame{--motion:${motion?'running':'paused'}}`}</style>
 </main>
}
