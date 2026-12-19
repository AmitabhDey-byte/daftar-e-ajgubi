import { names } from '../Character';
import { route } from './navigation';
import type { ActorState, EventRecord, EventType, GameEvent, GameState } from './model';
import { NPCS, distance, point, type Npc } from './world';

type EventInput = Omit<GameEvent,'id'|'dueTick'|'priority'> & { delay?:number; priority?:number };
const MAX_CHAOS = 100;
const ORDER = (a:GameEvent,b:GameEvent) => a.dueTick-b.dueTick || b.priority-a.priority || a.id-b.id;

export function enqueue(state:GameState, input:EventInput) {
  const { delay=0, priority=0, ...event }=input;
  state.queue=[...state.queue,{...event,id:state.nextId++,dueTick:state.tick+delay,priority}].sort(ORDER);
}

function follow(state:GameState, event:GameEvent, next:Partial<EventInput> & Pick<EventInput,'type'|'note'>) {
  const { instigator, actionId, room, source, target, item, severity }=event;
  enqueue(state,{ instigator,actionId,room,source,target,item,severity,parentId:event.id,...next });
}

export function claimCooldown(state:GameState, key:string, ticks:number) {
  if ((state.cooldowns[key] ?? 0)>state.tick) return false;
  state.cooldowns[key]=state.tick+ticks;
  return true;
}

function react(state:GameState, id:Npc, emotion:ActorState['emotion'], action:ActorState['action'], ticks=23) {
  const npc=state.characters[id];
  npc.emotion=emotion;
  npc.action=action;
  npc.reactingUntil=state.tick+ticks;
  npc.availableAt=Math.max(npc.availableAt,state.tick+ticks);
}

function grudge(state:GameState, id:Npc, against:Npc | 'nyara') {
  const npc=state.characters[id];
  npc.relationships[against]=Math.max(-12,(npc.relationships[against] ?? 0)-2);
}

function addChaos(state:GameState, event:GameEvent, amount:number) {
  const delta=Math.min(amount,MAX_CHAOS-state.chaos);
  if (delta<=0) return 0;
  state.chaos+=delta;
  state.peakChaos=Math.max(state.peakChaos,state.chaos);
  follow(state,event,{type:'OFFICE_CHAOS_INCREASED',note:`Disorder increased by ${delta}.`,severity:0,priority:-1});
  return delta;
}

function breakFan(state:GameState, event:GameEvent) {
  if (state.objects.fan.condition!=='on' || !claimCooldown(state,'fan-break',100)) return;
  follow(state,event,{
    type:'FAN_BROKEN',target:'fan',severity:5,delay:5,priority:3,
    note:'Loose paper caught in the ceiling fan. The blades stopped and the circular came back stamped.',
  });
}

function routine(state:GameState, event:GameEvent) {
  return true;
}

function resolve(state:GameState, event:GameEvent): Pick<EventRecord,'outcome'|'chaosDelta'> {
  let amount=0;
  const done=(outcome: EventRecord['outcome']='resolved') => ({ outcome,chaosDelta:addChaos(state,event,amount) });
  switch (event.type) {
    case 'WORK_PROCESSED':
      state.productivity=Math.min(100,state.productivity+2);
      break;
    case 'EMPLOYEE_NOTICED':
      react(state,'budho','talking','talk',25);
      break;
    case 'NPC_ROUTINE':
      return done(routine(state,event)?'resolved':'cancelled');
    case 'ITEM_TAKEN':
      if (event.target==='dispatch_docket') follow(state,event,{
        type:'DOCUMENT_MISSING',source:'udo',target:'dispatch_docket',severity:3,priority:2,delay:18,
        note:'Udo found an empty space under the dispatch stamp.',
      });
      break;
    case 'DOCUMENT_MISSING':
      if (['home','filed'].includes(state.objects.dispatch_docket.location)) return done('cancelled');
      if (!claimCooldown(state,'missing-docket',90)) return done('cancelled');
      react(state,'udo','surprised','talk');
      amount=8;
      follow(state,event,{
        type:'UDO_ACCUSATION',source:'udo',target:'kakkeshwar',severity:3,delay:11,priority:2,
        note:'Udo accuses Kakkeshwar of counting the docket out of existence.',
      });
      break;
    case 'UDO_ACCUSATION':
      grudge(state,'udo','kakkeshwar');
      grudge(state,'kakkeshwar','udo');
      react(state,'udo','angry','argue');
      amount=7;
      follow(state,event,{
        type:'KAKKESHAR_ARGUMENT',source:'kakkeshwar',target:'udo',severity:4,delay:13,priority:2,
        note:'Kakkeshwar demands that Udo prove the docket ever existed.',
      });
      break;
    case 'KAKKESHAR_ARGUMENT':
      react(state,'kakkeshwar','angry','argue',32);
      amount=10;
      if (state.characters.cat.room===event.room) follow(state,event,{
        type:'CAT_ANGRY',source:'cat',target:'telephone',severity:4,delay:12,priority:2,
        note:'The Cat objects to the volume of the proceedings.',
      });
      break;
    case 'CAT_ANGRY':
      react(state,'cat','angry','argue',28);
      amount=6;
      if (state.objects.telephone.condition!=='fallen' && claimCooldown(state,'telephone-fall',75)) follow(state,event,{
        type:'TELEPHONE_FALLEN',source:'cat',target:'telephone',severity:5,delay:10,priority:3,
        note:'The Cat knocks the telephone off the desk. The Department of Wrong Numbers stays on the line.',
      });
      break;
    case 'TELEPHONE_FALLEN':
      state.objects.telephone.condition='fallen';
      state.objects.telephone.disturbed=true;
      amount=13;
      break;
    case 'TELEPHONE_RINGING':
      if (state.objects.telephone.condition==='fallen') return done('cancelled');
      state.objects.telephone.condition='ringing';
      amount=3;
      if (distance(state.characters.cat.position,state.objects.telephone.position)<3.7 && state.chaos>=38 && claimCooldown(state,'ring-annoys-cat',65)) follow(state,event,{
        type:'CAT_ANGRY',source:'cat',target:'telephone',severity:3,delay:12,
        note:'The telephone rings one time too many for the Cat.',
      });
      break;
    case 'CHAIR_MOVED':
      amount=5;
      if (claimCooldown(state,'chair-phone',45)) follow(state,event,{
        type:'TELEPHONE_RINGING',source:'waiting_chair',target:'telephone',severity:2,delay:10,
        note:'The waiting chair snags the telephone cord. The line rings backwards.',
      });
      break;
    case 'FILE_THROWN':
      amount=event.item==='tea_cup'?8:7;
      if (event.room==='main_hall' && event.item!=='tea_cup') breakFan(state,event);
      if (event.room==='reception' && state.characters.cat.room===event.room && claimCooldown(state,'thrown-near-cat',55)) {
        follow(state,event,{
          type:'CAT_ANGRY',source:'cat',target:'telephone',severity:4,delay:9,
          note:'A flying object crosses the Cat’s reception counter.',
        });
      }
      break;
    case 'FAN_BROKEN':
      if (state.objects.fan.condition!=='on') return done('cancelled');
      state.objects.fan.condition='broken';
      state.objects.fan.disturbed=true;
      react(state,'budho','surprised','stumble');
      amount=14;
      break;
    case 'NPC_ADDRESSED': {
      const id=event.target as Npc;
      const person=state.characters[id];
      if ((person.relationships.nyara ?? 0)<=-4) react(state,id,'angry','idle',14);
      else if (person.emotion!=='angry') react(state,id,id==='hijibijbij'?'happy':'talking','talk',20);
      break;
    }
    case 'NPC_DISTURBED': {
      const id=event.target as Npc;
      const repeat=state.disturbances[id] ?? 1;
      grudge(state,id,'nyara');
      const angry=id==='cat' || id==='udo' || id==='kakkeshwar' || (state.characters[id].relationships.nyara ?? 0)<=-6;
      react(state,id,angry?'angry':id==='hijibijbij'?'happy':'surprised',
        angry?'argue':id==='hijibijbij'?'laugh':'stumble');
      amount=4+Math.min(4,repeat-1)+(state.chaos>=55?2:0);
      if (id==='cat' && (repeat>=2 || state.chaos>=32) && claimCooldown(state,'cat-disturbed',60)) {
        follow(state,event,{type:'CAT_ANGRY',source:'cat',target:'telephone',severity:4,delay:9,note:'The Cat formally objects to Nyara’s presence.'});
      }
      if (id==='udo' && repeat>=2 && distance(state.characters.udo.position,state.characters.kakkeshwar.position)<5 && claimCooldown(state,'udo-argues',60)) {
        follow(state,event,{type:'UDO_ACCUSATION',source:'udo',target:'kakkeshwar',severity:3,delay:9,note:'Udo blames Kakkeshwar for encouraging Nyara.'});
      }
      break;
    }
    case 'TOTAL_CHANGED':
      // The accounts discrepancy reaches the clerk at reception.
      amount=7;
      follow(state,event,{type:'KAKKESHAR_ARGUMENT',source:'kakkeshwar',target:'udo',room:'reception',severity:4,delay:25,note:'The accounts discrepancy reaches Kakkeshwar, who demands a recount.'});
      break;
    case 'ARCHIVE_DISTURBED':
      amount=8;
      follow(state,event,{type:'TELEPHONE_RINGING',room:'reception',source:'archive_cabinet',target:'telephone',delay:22,severity:2,note:'The archive reports a drawer open tomorrow and calls reception today.'});
      break;
    case 'CIRCULAR_TYPED':
      amount=5;
      if (state.chaos>=40) breakFan(state,event);
      break;
    case 'KETTLE_RATTLED':
      amount=3;
      break;
    case 'LAMP_TAPPED':
    case 'RICKSHAW_BELL':
      amount=2;
      break;
    default:
      break;
  }
  return done();
}

export function resolveDue(state:GameState) {
  while (state.queue[0]?.dueTick<=state.tick) {
    const event=state.queue[0];
    state.queue=state.queue.slice(1);
    state.eventHistory=[...state.eventHistory,{...event,tick:state.tick,...resolve(state,event)}];
  }
}

export function beginRoutines(state:GameState) {
  enqueue(state,{
    type:'TELEPHONE_RINGING',source:'office',room:'reception',target:'telephone',delay:210,severity:1,instigator:'office',
    note:'A scheduled call from the Department of Wrong Numbers reaches reception.',
  });
}

export function nearbyDisturbance(state:GameState, id:Npc) {
  const npc=state.characters[id];
  return npc.room===state.room && distance(npc.position,state.player.position)<1.38;
}

export function actorNotice(id:Npc, repeated:boolean) {
  const verb=repeated?'is keeping count of the interruptions':'turns to see who is interrupting';
  return `${names[id]} ${verb}.`;
}

export const thrownLanding = (position:GameState['player']['position']) => point(position.x,Math.max(-3.1,position.z-1.65));
