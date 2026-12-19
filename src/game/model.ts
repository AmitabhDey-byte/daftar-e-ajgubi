import type { Person } from '../Character';
import type { Condition, Npc, ObjectId, Position, RoomId, Verb } from './world';

export const TICK_MS = 100;
export const SHIFT_TICKS = 3000;
export type Expression = 'idle' | 'angry' | 'surprised' | 'happy' | 'talking';
export type Animation = 'talk' | 'walk' | 'run' | 'stumble' | 'laugh' | 'argue' | 'idle'
  | 'start' | 'stop' | 'backward' | 'turn_left' | 'turn_right' | 'look_at'
  | 'sit' | 'sit_down' | 'stand_up' | 'write' | 'read' | 'sort' | 'pickup' | 'putdown'
  | 'open_drawer' | 'search' | 'type' | 'phone' | 'stamp' | 'carry' | 'pass' | 'receive'
  | 'confused' | 'surprised' | 'shrug' | 'point' | 'celebrate' | 'disappointed' | 'nervous' | 'react' | 'look_around' | 'complain';
export type Phase = 'ready' | 'shift' | 'hearing' | 'verdict';
export type EventType =
  | 'SHIFT_STARTED' | 'ROOM_ENTERED' | 'INSPECTED' | 'NPC_ROUTINE' | 'NPC_ADDRESSED' | 'NPC_DISTURBED'
  | 'ITEM_TAKEN' | 'ITEM_DROPPED' | 'ITEM_RETURNED' | 'FILE_THROWN' | 'CHAIR_MOVED' | 'TELEPHONE_RINGING'
  | 'TELEPHONE_ANSWERED' | 'TELEPHONE_FALLEN' | 'CAT_ANGRY' | 'UDO_ACCUSATION' | 'KAKKESHAR_ARGUMENT'
  | 'DOCUMENT_MISSING' | 'FAN_SWITCHED' | 'FAN_BROKEN' | 'CIRCULAR_TYPED' | 'ARCHIVE_DISTURBED'
  | 'CABINET_CLOSED' | 'TOTAL_CHANGED' | 'BEADS_COUNTED' | 'DOOR_SWITCHED' | 'KETTLE_RATTLED'
  | 'RICKSHAW_BELL' | 'LAMP_TAPPED' | 'DOCKET_FILED' | 'OFFICE_CHAOS_INCREASED' | 'HEARING_CALLED'
  | 'WORK_PROCESSED' | 'EMPLOYEE_NOTICED' | 'TASK_ASSIGNED' | 'TASK_STARTED' | 'TASK_COMPLETED' | 'TASK_REJECTED';
export type Target = ObjectId | Person;

export type GameEvent = {
  id: number;
  type: EventType;
  dueTick: number;
  priority: number;
  room: RoomId;
  source: Target | 'office';
  target?: Target;
  item?: ObjectId;
  severity: number;
  instigator: 'nyara' | 'office';
  actionId?: number;
  parentId?: number;
  note: string;
};
export type EventRecord = GameEvent & { tick: number; outcome: 'resolved' | 'cancelled'; chaosDelta: number };
export type ActionRecord = {
  id:number; tick:number; room:RoomId; verb:Verb | 'move' | 'enter';
  target?:Target | RoomId; result:string; position?:Position;
};

export type ActorState = {
  room: RoomId;
  position: Position;
  path: Position[];
  emotion: Expression;
  action: Animation;
  reactingUntil: number;
  availableAt: number;
  routineStep: number;
  workPhase:number;
  nextActivity:number;
  lookAt?:Position;
  carrying?:boolean;
  assignment?:{id:string;role:'research'|'planning'|'execution'|'quality'};
  relationships: Partial<Record<Person, number>>;
};
export type ObjectState = {
  room: RoomId; position: Position; condition: Condition;
  location: 'home' | 'inventory' | 'floor' | 'filed';
  disturbed: boolean;
};
export type Objective = 'collect_docket' | 'file_docket' | 'docket_filed';
export type Verdict = { code:'cleared'|'warning'|'reprimand'|'suspended'; score:number; label:string; consequence:string };
export type HearingCase = {
  schemaVersion:1;
  durationMs:number;
  accused:'nyara';
  venue:'directors_room';
  roles:{ judge:'owl_judge'; prosecutor:'kakkeshwar'; hostileWitness:'cat'; unreliableWitness:'hijibijbij' };
  actions:ActionRecord[];
  events:EventRecord[];
  pendingAtBell:GameEvent[];
  charactersAffected:Person[];
  objectsDisturbed:ObjectId[];
  chaos:number;
  peakChaos:number;
  productivity:number;
  objective:Objective;
  mostRidiculousIncident:EventRecord | null;
  verdict:Verdict;
};
export type Interaction = { verb:Verb; target:Target; item?:ObjectId };
export type GameState = {
  phase:Phase;
  tick:number;
  room:RoomId;
  player:{ position:Position; path:Position[]; inventory:ObjectId[]; pending:Interaction | null; steering:boolean; speed:number; direction?:Position };
  characters:Record<Person,ActorState>;
  objects:Record<ObjectId,ObjectState>;
  chaos:number;
  peakChaos:number;
  productivity:number;
  completedTasks:string[];
  queue:GameEvent[];
  eventHistory:EventRecord[];
  actionHistory:ActionRecord[];
  cooldowns:Record<string,number>;
  disturbances:Partial<Record<Npc, number>>;
  objective:Objective;
  caseFile:HearingCase | null;
  notice:string;
  nextId:number;
};
