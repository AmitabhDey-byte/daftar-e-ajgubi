import { advance, route, step } from './navigation';
import { claimCooldown, enqueue } from './events';
import { NPC_IDS, WORLD, distance, point, type Npc, type Position, type RoomId } from './world';
import type { Animation, GameState } from './model';

type WorkStop={room:RoomId;position:Position;action:Animation;duration:number;note:string};
const STOP:Record<Npc,WorkStop[]>={
  kakkeshwar:[
    {room:'accounting',position:point(.2,.95),action:'sit_down',duration:15,note:'Kakkeshwar takes his place at the accounts desk.'},
    {room:'accounting',position:point(.2,.95),action:'write',duration:55,note:'Kakkeshwar reconciles the day’s accounts.'},
    {room:'accounting',position:point(.2,.95),action:'stand_up',duration:15,note:'Kakkeshwar stands to check the archive.'},
    {room:'archive',position:point(-1.3,-.80),action:'open_drawer',duration:20,note:'Kakkeshwar opens the ledger cabinet.'},
    {room:'archive',position:point(-1.3,-.80),action:'search',duration:30,note:'Kakkeshwar searches the marked drawer.'},
    {room:'archive',position:point(-1.3,-.80),action:'pickup',duration:20,note:'Kakkeshwar retrieves a ledger.'},
    {room:'accounting',position:point(.2,.95),action:'putdown',duration:18,note:'Kakkeshwar returns the ledger to the desk.'},
    {room:'accounting',position:point(.2,.95),action:'write',duration:65,note:'Kakkeshwar resumes writing.'},
  ],
  budho:[
    {room:'main_hall',position:point(2.7,1.05),action:'type',duration:42,note:'Budho types the index of misplaced indexes.'},
    {room:'main_hall',position:point(-2.7,1.05),action:'search',duration:37,note:'Budho searches a colleague’s desk for his reminder.'},
    {room:'main_hall',position:point(.2,2.8),action:'read',duration:29,note:'Budho finds the note on the back of the form.'},
  ],
  udo:[
    {room:'reception',position:point(1.9,.9),action:'sort',duration:38,note:'Udo sorts the dispatch queue by personal importance.'},
    {room:'main_hall',position:point(-.5,1.7),action:'complain',duration:24,note:'Udo interrupts the main hall to dispute a signature.'},
    {room:'accounting',position:point(2.7,1.4),action:'argue',duration:31,note:'Udo takes his objection to the accounts officer.'},
    {room:'reception',position:point(1.6,2.1),action:'read',duration:35,note:'Udo checks whether reception has noticed his absence.'},
  ],
  hijibijbij:[
    {room:'corridor',position:point(-2.2,1.3),action:'look_around' as Animation,duration:29,note:'Hijibijbij watches Tuesday cross the corridor.'},
    {room:'main_hall',position:point(-4.4,1.7),action:'shrug',duration:30,note:'Hijibijbij proposes a different order for the days.'},
    {room:'tea_stall',position:point(-1,1),action:'read',duration:34,note:'Hijibijbij reads the steam as an incoming circular.'},
  ],
  cat:[
    {room:'reception',position:point(-2.8,.7),action:'sit',duration:54,note:'The Cat guards the reception counter.'},
    {room:'reception',position:point(-4.6,-1.9),action:'idle',duration:40,note:'The Cat inspects a shifting patch of sunlight.'},
    {room:'reception',position:point(.7,.8),action:'read',duration:43,note:'The Cat watches the telephone for insubordination.'},
  ],
};
const SPEED:Record<Npc,number>={cat:.16,kakkeshwar:.17,hijibijbij:.19,udo:.235,budho:.13};
const GATE=point(-4.95,2.9);
const WORKSTATIONS:Record<'research'|'planning'|'execution'|'quality',WorkStop>={
  research:{room:'archive',position:point(-1.3,-.8),action:'read',duration:30,note:'Budho checks source material for the Director’s assignment.'},
  planning:{room:'main_hall',position:point(-2.7,.8),action:'sort',duration:30,note:'Hijibijbij arranges the plan and acceptance criteria.'},
  execution:{room:'main_hall',position:point(-.45,.75),action:'type',duration:30,note:'Udo types the requested deliverable.'},
  quality:{room:'accounting',position:point(.2,.95),action:'write',duration:30,note:'Kakkeshwar checks the submitted report against the plan.'},
};

function nextRoom(from:RoomId,to:RoomId) {
  const queue:[RoomId,RoomId[]][]=[[from,[]]],seen=new Set<RoomId>([from]);
  while(queue.length) {
    const [room,path]=queue.shift()!;
    if(room===to)return path[0];
    for(const exit of WORLD[room].exits) if(!seen.has(exit)){seen.add(exit);queue.push([exit,[...path,exit]]);}
  }
}

export function steerActor(state:GameState,id:Npc,position:Position) {
  const actor=state.characters[id];
  let desired=position;
  for(const otherId of [...NPC_IDS,'nyara' as const]) {
    if(otherId===id)continue;
    const other=state.characters[otherId];
    if(other.room!==actor.room)continue;
    const gap=distance(desired,other.position);
    if(gap<.48 && gap>.001) {
      desired=step(actor.room,actor.position,point(desired.x-other.position.x,desired.z-other.position.z),.10);
    }
  }
  return desired;
}

export function updateEmployees(state:GameState) {
  for(const id of NPC_IDS) {
    const actor=state.characters[id];
    if(actor.reactingUntil>state.tick) {
      actor.lookAt=actor.room===state.room?state.player.position:undefined;
      continue;
    }
    const home=actor.assignment?WORKSTATIONS[actor.assignment.role]:STOP[id][actor.workPhase%STOP[id].length];
    // An employee notices an approaching recruit once per encounter cooldown.
    if(!actor.assignment && id==='budho' && actor.room===state.room && state.room==='main_hall' &&
       distance(actor.position,state.player.position)<3.6 && claimCooldown(state,'notice:'+id,240)) {
      actor.path=route(actor.room,actor.position,point(state.player.position.x+.65,state.player.position.z));
      actor.lookAt=state.player.position;
      actor.action='stand_up';
      actor.reactingUntil=state.tick+12;
      actor.nextActivity=state.tick+34;
      enqueue(state,{type:'EMPLOYEE_NOTICED',source:id,target:'nyara',room:actor.room,instigator:'office',severity:0,
        delay:30,note:'Budho notices Nyara, stands up and walks over with a practical suggestion.'});
      continue;
    }
    const goal=actor.room===home.room?home.position:GATE;
    if(!actor.path.length && distance(actor.position,goal)>.35 && actor.nextActivity<=state.tick)actor.path=route(actor.room,actor.position,goal);
    if(actor.path.length) {
      const next=advance(actor.position,actor.path,SPEED[id]);
      actor.position=steerActor(state,id,next.position);
      actor.path=distance(actor.position,next.position)<.12?next.path:route(actor.room,actor.position,goal);
      actor.action=actor.carrying?'carry':'walk';
      actor.lookAt=actor.path[0];
      continue;
    }
    if(actor.nextActivity>state.tick)continue;
    if(actor.room!==home.room) {
      const destination=nextRoom(actor.room,home.room);
      if(destination){actor.room=destination;actor.position=GATE;actor.path=[];}
      continue;
    }
    if(actor.assignment && actor.action===home.action)continue;
    if(actor.action===home.action && actor.nextActivity>0) {
      if(home.action==='pickup')actor.carrying=true;
      if(home.action==='putdown')actor.carrying=false;
      if(home.action==='write' || home.action==='type' || home.action==='sort') {
        enqueue(state,{type:'WORK_PROCESSED',source:id,room:actor.room,instigator:'office',severity:0,note:home.note});
      }
      actor.workPhase++;
      actor.nextActivity=state.tick+1;
      actor.action='idle';
      continue;
    }
    actor.action=home.action;
    actor.nextActivity=state.tick+home.duration;
    actor.lookAt=point(actor.position.x,actor.position.z-1);
    enqueue(state,{type:'NPC_ROUTINE',source:id,room:actor.room,instigator:'office',severity:0,note:home.note});
    if(id==='udo' && home.action==='argue' && claimCooldown(state,'autonomous-argument',260)) {
      enqueue(state,{type:'UDO_ACCUSATION',source:'udo',target:'kakkeshwar',room:'reception',instigator:'office',severity:2,
        note:'Udo’s unsolicited accounts inspection begins an argument that reaches reception.'});
    }
  }
}
