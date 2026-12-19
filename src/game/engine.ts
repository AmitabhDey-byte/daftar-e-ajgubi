import { names } from '../Character';
import { actorNotice, beginRoutines, claimCooldown, enqueue, nearbyDisturbance, resolveDue, thrownLanding } from './events';
import { compileCase } from './hearing';
import { SHIFT_TICKS, type ActorState, type EventType, type GameState, type Interaction, type Target } from './model';
import { advance, route, step } from './navigation';
import { updateEmployees } from './behaviour';
import { ENTRY, NPC_IDS, NPCS, OBJECT_IDS, PEOPLE, WORLD, distance, point, prop, walkable,
  type Npc, type ObjectId, type Position, type RoomId, type Verb } from './world';

export type Command =
  | { type:'start' | 'reset' | 'verdict' }
  | { type:'tick'; direction?:Position; run?:boolean }
  | { type:'end_day' }
  | { type:'workforce'; id:string; accepted:boolean; note:string }
  | { type:'work_orders'; orders:{employee:Npc;id:string;role:'research'|'planning'|'execution'|'quality'}[]; received:{id:string;prompt:string}[] }
  | { type:'move'; to:Position }
  | { type:'travel'; room:RoomId }
  | { type:'interact'; interaction:Interaction };

export function createGame():GameState {
  const characters={} as GameState['characters'];
  for (const id of PEOPLE) {
    const profile=id==='nyara'?null:NPCS[id];
    characters[id]={
      room:profile?.room ?? 'reception',position:profile?.position ?? ENTRY,path:[],emotion:'idle',
      action:'idle',reactingUntil:0,availableAt:0,routineStep:0,
      workPhase:0,nextActivity:15,
      relationships:profile?{[profile.grudge]:-1}: {},
    };
  }
  const objects={} as GameState['objects'];
  for (const id of OBJECT_IDS) {
    const def=prop(id);
    objects[id]={room:def.room,position:point(def.at.x,def.at.z),condition:def.initial,location:'home',disturbed:false};
  }
  return {
    phase:'ready',tick:0,room:'reception',player:{ position:ENTRY,path:[],inventory:[],pending:null,steering:false,speed:0 },
    characters,objects,chaos:0,peakChaos:0,queue:[],eventHistory:[],actionHistory:[],cooldowns:{},disturbances:{},
    objective:'collect_docket',caseFile:null,notice:'Report to the reception counter.',nextId:1,
    productivity:0,completedTasks:[],
  };
}

function draft(state:GameState):GameState {
  const characters={...state.characters};
  for (const id of PEOPLE) characters[id]={...characters[id],relationships:{...characters[id].relationships}};
  const objects={...state.objects};
  for (const id of OBJECT_IDS) objects[id]={...objects[id]};
  return {
    ...state,characters,objects,player:{...state.player},cooldowns:{...state.cooldowns},disturbances:{...state.disturbances},
  };
}

function record(state:GameState, verb:Verb | 'move' | 'enter', result:string, target?:Target | RoomId, position?:Position) {
  const id=state.nextId++;
  state.actionHistory=[...state.actionHistory,{id,tick:state.tick,room:state.room,verb,target,result,position}];
  return id;
}

function playerEvent(state:GameState, interaction:Interaction, type:EventType, note:string, severity=0) {
  state.notice=note;
  const actionId=record(state,interaction.verb,note,interaction.target);
  enqueue(state,{type,room:state.room,instigator:'nyara',source:'nyara',target:interaction.target,
    item:interaction.item,severity,note,actionId,priority:1});
}

const isObject=(target:Target):target is ObjectId => Object.prototype.hasOwnProperty.call(OBJECTS_BY_ID,target);
const OBJECTS_BY_ID=Object.fromEntries(OBJECT_IDS.map(id=>[id,true]));
const REACH=.88;

function approach(state:GameState, interaction:Interaction):Position | null {
  const { target,verb }=interaction;
  if (verb==='throw' || verb==='drop') return state.player.inventory.includes(target as ObjectId)?state.player.position:null;
  if (!isObject(target)) {
    const actor=state.characters[target];
    return target!=='nyara' && actor.room===state.room ? actor.position : null;
  }
  const object=state.objects[target], def=prop(target);
  if (verb==='return') return def.room===state.room && state.player.inventory.includes(target)?def.approach:null;
  if (object.room!==state.room || object.location==='filed' || object.location==='inventory') return null;
  return object.location==='floor'?object.position:def.approach;
}

function putDown(state:GameState, id:ObjectId, interaction:Interaction) {
  const { verb }=interaction;
  if (!state.player.inventory.includes(id)) return;
  const object=state.objects[id];
  const def=prop(id);
  state.player.inventory=state.player.inventory.filter(item=>item!==id);
  if (verb==='return') {
    object.location='home';
    object.room=def.room;
    object.position=point(def.at.x,def.at.z);
    if (id==='dispatch_docket') state.objective='collect_docket';
    playerEvent(state,interaction,'ITEM_RETURNED',`${def.label} returned to its original place.`);
    return;
  }
  const landing=verb==='throw'?thrownLanding(state.player.position):state.player.position;
  object.room=state.room;
  object.position=walkable(state.room,landing)?landing:state.player.position;
  object.location='floor';
  playerEvent(state,{...interaction,item:id},verb==='throw'?'FILE_THROWN':'ITEM_DROPPED',
    `${def.label} ${verb==='throw'?'went flying':'was set down'}.`,verb==='throw'?3:0);
}

function useProp(state:GameState, id:ObjectId, interaction:Interaction) {
  const object=state.objects[id];
  const fire=(type:EventType,note:string,severity=0)=>playerEvent(state,interaction,type,note,severity);
  switch (id) {
    case 'telephone':
      if (object.condition==='fallen' || object.condition==='ringing') {
        const fallen=object.condition==='fallen';
        object.condition='ready';
        fire('TELEPHONE_ANSWERED',fallen?'You put the telephone upright. The caller thanks the floor.':'You answer. The caller asks to speak to the ringing.');
      } else fire('TELEPHONE_RINGING','You ring the Department of Wrong Numbers.',2);
      break;
    case 'waiting_chair':
      object.condition=object.condition==='moved'?'ready':'moved';
      fire('CHAIR_MOVED','You move the waiting chair. The queue refuses to move with it.',2);
      break;
    case 'typewriter':
      fire('CIRCULAR_TYPED','You type a circular declaring that the typewriter is out of service.',2);
      break;
    case 'fan':
      if (object.condition==='broken') { state.notice='The fan cord now operates a completely stationary fan.'; return; }
      object.condition=object.condition==='on'?'off':'on';
      fire('FAN_SWITCHED',object.condition==='on'?'The ceiling fan resumes its deliberations.':'The ceiling fan comes to a reluctant stop.');
      break;
    case 'accounts_ledger':
      object.condition='moved';
      fire('TOTAL_CHANGED','You amend the accounts. The total is now one greater than itself.',3);
      break;
    case 'abacus':
      fire('BEADS_COUNTED','You count the beads. The abacus claims a rounding error.');
      break;
    case 'archive_cabinet':
      object.condition=object.condition==='open'?'ready':'open';
      if (object.condition==='open') fire('ARCHIVE_DISTURBED','You pull the wrong drawer. It contains tomorrow’s complaints.',3);
      else fire('CABINET_CLOSED','You shut the drawer on a complaint that has not happened yet.');
      break;
    case 'bureau_seal':
      if (!state.player.inventory.includes('dispatch_docket')) {
        fire('INSPECTED',state.objective==='docket_filed'?'The docket is already filed.':'The Director’s seal needs the dispatch docket from reception.');
        return;
      }
      state.player.inventory=state.player.inventory.filter(item=>item!=='dispatch_docket');
      state.objects.dispatch_docket.location='filed';
      state.objects.dispatch_docket.room='directors_room';
      state.objective='docket_filed';
      state.productivity=Math.min(100,state.productivity+18);
      fire('DOCKET_FILED','Dispatch docket stamped and filed. Your appointment is officially provisional.');
      break;
    case 'door_7half':
      object.condition=object.condition==='open'?'ready':'open';
      fire('DOOR_SWITCHED',object.condition==='open'?'Door 7½ opens on the same corridor.':'Door 7½ closes. The corridor stays open.');
      break;
    case 'kettle':
      fire('KETTLE_RATTLED','The tea kettle sends up an unauthorized requisition.',1);
      break;
    case 'rickshaw':
      fire('RICKSHAW_BELL','The rickshaw bell rings. No one admits to calling it.',1);
      break;
    case 'lane_lamp':
      object.condition=object.condition==='on'?'off':'on';
      fire('LAMP_TAPPED',object.condition==='on'?'The lamp comes on. Its shadow clocks out.':'The lamp goes out. Its shadow stays late.',1);
      break;
    default:
      return;
  }
  object.disturbed=true;
}

function perform(state:GameState, interaction:Interaction) {
  const { target,verb }=interaction;
  if (!isObject(target)) {
    const id=target as Npc;
    if (!nearbyDisturbance(state,id)) return;
    state.characters[id].lookAt=state.player.position;
    if (verb==='examine') playerEvent(state,interaction,'INSPECTED',NPCS[id].trait);
    if (verb==='talk') playerEvent(state,interaction,'NPC_ADDRESSED',`You greet ${names[id]}. ${NPCS[id].trait}`);
    if (verb==='disturb') {
      const actor=state.characters[id];
      if (actor.availableAt>state.tick || !claimCooldown(state,'interrupt:'+id,22)) {
        state.notice=`${names[id]} is busy. Try again after the current interruption.`;
        return;
      }
      state.disturbances[id]=(state.disturbances[id] ?? 0)+1;
      playerEvent(state,interaction,'NPC_DISTURBED',actorNotice(id,(state.disturbances[id] ?? 0)>1),2);
    }
    return;
  }
  const def=prop(target), object=state.objects[target];
  const visual={telephone:'phone',typewriter:'type',archive_cabinet:'open_drawer',bureau_seal:'stamp',accounts_ledger:'read'} as const;
  state.characters.nyara.action=interaction.verb==='take'?'pickup':interaction.verb==='drop'?'putdown':
    visual[target as keyof typeof visual] ?? 'read';
  state.characters.nyara.reactingUntil=state.tick+15;
  if (verb==='examine') { playerEvent(state,interaction,'INSPECTED',def.detail); return; }
  if (verb==='throw' || verb==='drop' || verb==='return') { putDown(state,target,interaction); return; }
  if (verb==='take' && def.portable && (object.location==='home' || object.location==='floor')) {
    object.location='inventory';
    object.disturbed=true;
    state.player.inventory=[...state.player.inventory,target];
    if (target==='dispatch_docket') state.objective='file_docket';
    playerEvent(state,interaction,'ITEM_TAKEN',`Picked up ${def.label.toLowerCase()}.`);
    return;
  }
  if (def.action?.verb===verb) {
    if (!claimCooldown(state,'use:'+target,13)) { state.notice='Give the office a moment to catch up.'; return; }
    useProp(state,target,interaction);
  }
}

function requestInteraction(state:GameState, interaction:Interaction) {
  const goal=approach(state,interaction);
  if (!goal) { state.notice='That interaction is unavailable here.'; return; }
  if (distance(state.player.position,goal)<=REACH) {
    state.player.pending=null;
    state.player.path=[];
    perform(state,interaction);
  } else {
    state.player.path=route(state.room,state.player.position,goal);
    state.player.pending=state.player.path.length?interaction:null;
    state.notice=state.player.pending?'Walking to the selected interaction…':'That spot is out of reach.';
  }
}

function setPlayer(state:GameState, position:Position, moving:boolean) {
  state.player.position=position;
  const player=state.characters.nyara;
  player.position=position;
  player.room=state.room;
  player.action=moving?'walk':'idle';
}

function tick(state:GameState, direction?:Position, running=false) {
  state.tick++;
  const player=state.player;
  const was=player.position;
  if (direction && (direction.x || direction.z)) {
    player.pending=null;
    player.path=[];
    player.speed=Math.min(running?.46:.25,player.speed+.075);
    player.direction=direction;
    const position=step(state.room,was,direction,player.speed);
    if (!player.steering && distance(was,position)>.005) record(state,'move','Nyara walked across the room.',undefined,was);
    player.steering=distance(was,position)>.005;
    setPlayer(state,position,distance(was,position)>.005);
    if(running && state.characters.nyara.action==='walk')state.characters.nyara.action='run';
  } else {
    player.speed=Math.max(0,player.speed-.085);
    player.steering=false;
    const next=player.speed>0 && player.direction && !player.path.length && !player.pending?
      {position:step(state.room,was,player.direction,player.speed),path:player.path}:advance(was,player.path,.25);
    player.path=next.path;
    if(distance(was,next.position)>.005 || state.characters.nyara.reactingUntil<=state.tick)
      setPlayer(state,next.position,distance(was,next.position)>.005);
    if (player.pending) {
      const goal=approach(state,player.pending);
      if (!goal || distance(player.position,goal)<=REACH || !player.path.length) requestInteraction(state,player.pending);
      if (!goal) player.pending=null;
    }
  }
  updateEmployees(state);
  resolveDue(state);
  if (state.tick>=SHIFT_TICKS) finishDay(state);
}

function finishDay(state:GameState) {
    state.phase='hearing';
    state.player.pending=null;
    state.player.path=[];
    state.characters.nyara.action='idle';
    enqueue(state,{type:'HEARING_CALLED',source:'office',room:state.room,instigator:'office',severity:0,
      note:'The disciplinary bell has rung. The Owl Judge calls the hearing.',priority:10});
    resolveDue(state);
    state.caseFile=compileCase(state);
}

export function gameReducer(previous:GameState, command:Command):GameState {
  if (command.type==='reset') return createGame();
  if (command.type==='start' && previous.phase==='ready') {
    const state=createGame();
    state.phase='shift';
    enqueue(state,{type:'SHIFT_STARTED',source:'office',room:state.room,instigator:'office',severity:0,note:'Nyara reports for the first shift.'});
    beginRoutines(state);
    resolveDue(state);
    return state;
  }
  if (command.type==='verdict' && previous.phase==='hearing') return {...previous,phase:'verdict'};
  if (previous.phase!=='shift') return previous;
  const state=draft(previous);
  switch (command.type) {
    case 'tick':
      tick(state,command.direction,command.run);
      break;
    case 'end_day':
      finishDay(state);
      break;
    case 'workforce':
      if(state.completedTasks.includes(command.id))return previous;
      state.completedTasks=[...state.completedTasks,command.id];
      if(command.accepted)state.productivity=Math.min(100,state.productivity+25);
      enqueue(state,{type:command.accepted?'TASK_COMPLETED':'TASK_REJECTED',source:'office',room:state.room,
        instigator:'office',severity:0,note:command.note});
      break;
    case 'work_orders':
      for(const received of command.received)if(claimCooldown(state,'assignment:'+received.id,SHIFT_TICKS+1))
        enqueue(state,{type:'TASK_ASSIGNED',source:'office',room:state.room,instigator:'office',severity:0,
          note:`Director received: ${received.prompt.slice(0,150)}`});
      for(const employee of NPC_IDS){
        const actor=state.characters[employee],order=command.orders.find(order=>order.employee===employee);
        if(actor.assignment?.id===order?.id && actor.assignment?.role===order?.role)continue;
        actor.assignment=order?{id:order.id,role:order.role}:undefined;
        actor.path=[];actor.nextActivity=state.tick;actor.action='stand_up';
        if(order && claimCooldown(state,'stage:'+order.id+order.role,SHIFT_TICKS+1))
          enqueue(state,{type:'TASK_STARTED',source:employee,room:actor.room,instigator:'office',severity:0,
            note:`${names[employee]} begins the ${order.role} stage at the assigned workstation.`});
      }
      break;
    case 'move':
      state.player.pending=null;
      state.player.path=route(state.room,state.player.position,command.to);
      record(state,'move',state.player.path.length?'Nyara walked across the room.':'Nyara reached a blocked spot.',undefined,command.to);
      break;
    case 'travel':
      if (!WORLD[state.room].exits.includes(command.room)) return previous;
      state.room=command.room;
      state.player.pending=null;
      state.player.path=[];
      state.player.steering=false;
      state.player.direction=undefined;
      state.player.speed=0;
      setPlayer(state,ENTRY,false);
      state.notice=`Entered ${WORLD[state.room].label}.`;
      enqueue(state,{type:'ROOM_ENTERED',room:state.room,source:'nyara',instigator:'nyara',severity:0,note:state.notice,
        actionId:record(state,'enter',state.notice,command.room)});
      break;
    case 'interact':
      requestInteraction(state,command.interaction);
      break;
    default:
      return previous;
  }
  resolveDue(state);
  return state;
}
