import type { Person } from '../Character';

export type Position = { x: number; z: number };
export type Anchor = Position & { y: number };
export const point = (x: number, z: number): Position => ({ x, z });
export const anchor = (x: number, y: number, z: number): Anchor => ({ x, y, z });
export type RoomId = 'street' | 'side_lane' | 'tea_stall' | 'reception' | 'main_hall' | 'accounting' | 'archive' | 'directors_room' | 'corridor';
export type Verb = 'examine' | 'take' | 'use' | 'disturb' | 'talk' | 'drop' | 'throw' | 'return';
export type Condition = 'ready' | 'open' | 'on' | 'off' | 'ringing' | 'fallen' | 'moved' | 'broken';
type Bounds = readonly [minX: number, maxX: number, minZ: number, maxZ: number];
type Room = { asset: string; label: string; exits: RoomId[]; blocked: Bounds[]; outside?: boolean };

export const WORLD: Record<RoomId, Room> = {
  reception: { asset: 'reception', label: 'Reception', exits: ['street', 'main_hall', 'corridor'], blocked: [[-3.1,1.65,-1.15,.14],[-4.65,-3.72,.27,1.23],[2.55,3.48,.27,1.23]] },
  main_hall: { asset: 'main-hall', label: 'Main Hall', exits: ['reception', 'accounting', 'corridor'], blocked: [[-3.9,-1.55,-1,.17],[-1.15,1.16,-1,.17],[1.55,3.9,-1,.17]] },
  accounting: { asset: 'accounting', label: 'Accounts', exits: ['main_hall', 'archive'], blocked: [[-1.57,2.06,-.64,.74],[-4.35,-1.88,-3.3,-2.53]] },
  archive: { asset: 'archive', label: 'Archive', exits: ['accounting', 'corridor'], blocked: [-3.9,-1.3,1.3,3.9].map(x => [x-.68,x+.68,-2.64,-1.40]) },
  directors_room: { asset: 'director', label: 'Director’s Chamber', exits: ['corridor'], blocked: [[-2.22,2.22,-1.30,.22]] },
  corridor: { asset: 'corridor', label: 'Corridor', exits: ['reception', 'main_hall', 'archive', 'directors_room'], blocked: [[3.31,5.38,-2.65,2.08]] },
  street: { asset: 'exterior', label: 'Bhootnath Lane', exits: ['reception', 'side_lane', 'tea_stall'], blocked: [[-5.36,-3.09,.46,1.86],[-2.96,0,1.54,2.69]], outside: true },
  side_lane: { asset: 'side-lane', label: 'Side Lane', exits: ['street', 'tea_stall'], blocked: [[.36,2.73,-1.78,-1.02]], outside: true },
  tea_stall: { asset: 'tea-stall', label: 'Tea Stall', exits: ['street', 'side_lane'], blocked: [[-2.34,2.34,-1.15,.16],[2.15,4.55,-.28,.73]], outside: true },
};

type Prop = {
  room: RoomId;
  label: string;
  detail: string;
  at: Anchor;
  approach: Position;
  initial: Condition;
  action?: { verb: 'take' | 'use' | 'disturb'; label: string };
  portable?: boolean;
};

export const OBJECTS = {
  dispatch_docket: { room:'reception', label:'Dispatch docket', detail:'The cover says “DO NOT REMOVE”. The instructions inside say “CARRY TO THE DIRECTOR”.', at:anchor(-1.7,1.36,-.28), approach:point(-1.65,.67), initial:'ready', portable:true, action:{verb:'take',label:'Take the docket'} },
  telephone: { room:'reception', label:'Telephone', detail:'Direct line to the Department of Wrong Numbers.', at:anchor(.42,1.97,.08), approach:point(.42,.69), initial:'ready', action:{verb:'use',label:'Answer or ring'} },
  waiting_chair: { room:'reception', label:'Waiting chair', detail:'Reserved for visitors waiting since 1904.', at:anchor(3,.96,.75), approach:point(3.7,1.49), initial:'ready', action:{verb:'disturb',label:'Move the chair'} },
  visitor_ledger: { room:'reception', label:'Visitor ledger', detail:'Every visitor has signed out three minutes before signing in.', at:anchor(-.85,1.30,-.34), approach:point(-.78,.68), initial:'ready' },
  typewriter: { room:'main_hall', label:'Typewriter', detail:'The machine has a key for every letter except the one you need.', at:anchor(-.35,1.62,-.10), approach:point(-.45,.68), initial:'ready', action:{verb:'use',label:'Type a circular'} },
  fan: { room:'main_hall', label:'Ceiling fan', detail:'Off, On, and Pending Approval. The last setting hums.', at:anchor(0,5.45,-1.40), approach:point(1.31,1.13), initial:'on', action:{verb:'use',label:'Pull the fan cord'} },
  circular: { room:'main_hall', label:'Loose circular', detail:'The memo prohibits the circulation of this memo.', at:anchor(.62,1.24,-.14), approach:point(.73,.70), initial:'ready', portable:true, action:{verb:'take',label:'Take the circular'} },
  accounts_ledger: { room:'accounting', label:'Accounts ledger', detail:'Expenses include two nonexistent goats and the difference between seven and eight.', at:anchor(1.33,1.73,.04), approach:point(1.35,1.14), initial:'ready', action:{verb:'disturb',label:'Change the total'} },
  abacus: { room:'accounting', label:'Abacus', detail:'One bead is filed under miscellaneous.', at:anchor(-.40,1.49,.11), approach:point(-.51,1.11), initial:'ready', action:{verb:'use',label:'Count the beads'} },
  archive_cabinet: { room:'archive', label:'Records cabinet', detail:'Drawers A through F and one drawer marked Tomorrow.', at:anchor(-1.32,1.49,-1.43), approach:point(-1.3,-.68), initial:'ready', action:{verb:'use',label:'Open or close a drawer'} },
  bureau_seal: { room:'directors_room', label:'Director’s seal', detail:'Validates the dispatch docket. The Director is currently a certificate.', at:anchor(.94,1.54,.06), approach:point(.98,.78), initial:'ready', action:{verb:'use',label:'File the dispatch docket'} },
  door_7half: { room:'corridor', label:'Door 7½', detail:'Opens to the corridor on both sides according to the floor plan.', at:anchor(0,1.97,-3.12), approach:point(0,-2.50), initial:'ready', action:{verb:'use',label:'Open or close the door'} },
  tea_cup: { room:'tea_stall', label:'Earthen tea cup', detail:'Tea paid for in advance. The cup is on loan from the government.', at:anchor(.30,1.82,.15), approach:point(.36,.72), initial:'ready', portable:true, action:{verb:'take',label:'Take the cup'} },
  kettle: { room:'tea_stall', label:'Tea kettle', detail:'The steam looks suspiciously like forms in triplicate.', at:anchor(-1.05,2.06,.06), approach:point(-1.10,.72), initial:'ready', action:{verb:'use',label:'Rattle the lid'} },
  rickshaw: { room:'street', label:'Rickshaw', detail:'Parked in the shortest queue in Calcutta.', at:anchor(-1.65,1.05,2.1), approach:point(-1.7,1.12), initial:'ready', action:{verb:'disturb',label:'Ring the bell'} },
  lane_lamp: { room:'side_lane', label:'Lane lamp', detail:'The shadow seems to have turned up for work early.', at:anchor(3.75,3.71,-3.02), approach:point(3.75,-2.4), initial:'on', action:{verb:'use',label:'Tap the lamp'} },
} as const satisfies Record<string, Prop>;
export type ObjectId = keyof typeof OBJECTS;
export const OBJECT_IDS = Object.keys(OBJECTS) as ObjectId[];
export const prop = (id: ObjectId): Prop => OBJECTS[id];
export const PEOPLE: Person[] = ['cat','kakkeshwar','hijibijbij','udo','budho','nyara'];
export type Npc = Exclude<Person, 'nyara'>;
type Profile = { room: RoomId; position: Position; patrol: Position; first: number; period: number; grudge: Person; routine: string; trait: string };
export const NPCS: Record<Npc, Profile> = {
  cat: { room:'reception', position:point(-2.48,.52), patrol:point(-2.48,.52), first:36, period:112, grudge:'udo', routine:'The Cat guards the reception counter.', trait:'Territorial. The reception desk belongs to the Cat.' },
  kakkeshwar: { room:'reception', position:point(-2.5,1.74), patrol:point(-1.07,.74), first:55, period:101, grudge:'udo', routine:'Kakkeshwar reconciles the same column twice.', trait:'Balances every account and remembers who made it unbalance.' },
  hijibijbij: { room:'corridor', position:point(-1.8,1.05), patrol:point(-.52,-.53), first:68, period:97, grudge:'kakkeshwar', routine:'Hijibijbij interrupts the corridor to dispute the direction of Tuesday.', trait:'Prone to interrupting a perfectly good argument with philosophy.' },
  udo: { room:'reception', position:point(1.05,1.62), patrol:point(1.92,.75), first:82, period:119, grudge:'budho', routine:'Udo audits the queue and finds it personally offensive.', trait:'Quick to accuse a colleague when the paperwork moves.' },
  budho: { room:'main_hall', position:point(2.96,2.38), patrol:point(-.5,2.57), first:44, period:124, grudge:'udo', routine:'Budho searches three desks for a note already in his pocket.', trait:'Usually lost. Occasionally sees exactly what went wrong.' },
};
export const NPC_IDS = Object.keys(NPCS) as Npc[];
export const ENTRY = point(2.85,2.75);

export const distance = (a: Position, b: Position) => Math.hypot(a.x-b.x,a.z-b.z);
export const inside = (p: Position) => p.x >= -5.15 && p.x <= 5.15 && p.z >= -3.32 && p.z <= 3.42;
export const walkable = (room: RoomId, p: Position) => inside(p) && !WORLD[room].blocked.some(
  ([x0,x1,z0,z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1
);
