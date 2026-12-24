import {BUILDING} from './building';
import {readJsonResponse} from '../api/http';
export const CAST={nyara:'Nyara · You',old_man:'The Little Old Man',byakoron:'Byakoron Singh',budho:'Budho',udo:'Udo',hijibijbij:'Hijibijbij',kakkeshwar:'Kakkeshwar Kuchkuche',cat:'The Cat',ghost:'The Office Ghost',owl:'Owl Judge',tea_seller:'Haripada · Tea Seller',peon:'Gopal · Peon',visitor:'Bimala · Visitor',clerk:'Niren · Clerk',archivist:'Haricharan · Archivist',archive_assistant:'Molina · Records Assistant',brahmadaitya:'Brahmadaitya',mecho_bhoot:'Mechho Bhoot',nalin:'Nalin · Works Clerk',charu:'Charu · Typist'} as const;
export type Actor=keyof typeof CAST;
export const LOCATIONS={reception:'Reception',main_hall:'Main Hall',accounting:'Accounts',archive:'Records Archive',directors_room:'Director’s Chamber',corridor:'Corridor',street:'Bhootnath Lane',side_lane:'Side Lane',tea_stall:'Tea Stall',upper_hall:'Upper Floor Landing',washroom:'Upper Floor Washroom',terrace:'Office Terrace'} as const;
export type Room=keyof typeof LOCATIONS;
export const EXITS=Object.fromEntries(Object.entries(BUILDING).map(([id,portals])=>[id,portals.map(portal=>portal.to)])) as Record<Room,Room[]>;
export type Commission={incident?:{state:'offered'|'paid'|'reported';bribe_paid:boolean;amount?:number;balance_after?:number};id:string;session_id:string;prompt:string;phase:string;task_id:string|null;fee:number;history:{phase:string;at:number}[];deliverable?:{title:string;markdown:string};receipt?:{amount:number;balance_after:number;paid_at:number;currency:string}};
export type Line={speaker:Actor;text:string;spoken_text?:string;audio_url?:string;emotion:string};
export type Exchange={id:string;scene:string;user_text:string;recipient:Actor;lines:Line[];source:'gemini'|'scripted'|'bank';error:string|null;at:number};
export type Session={wallet:number;commissions:Commission[];conversations:{document:Exchange;created_at:string}[]};
export type Snapshot={
  incident?:{scene:string;state:string;guest:string;can_report:boolean;missed:boolean;force:number;elapsed:number};
  room:Room;floor?:number;indoor?:boolean;street_visible?:boolean;
  folklore_actions?:Partial<Record<Actor,{start:number;until:number;action:string}>>;
  flow:string;chaos:string;context:string;context_label?:string;walking_to?:Room|'';
  doors?:{to:Room;open:boolean;x:number;z:number;angle:number}[];phone?:{state:string;callee:string};
  tea?:{state:string;servings:number};background_people?:number;next_chaos:number;time:number;
  player:{x:number;y?:number;z:number};actors:{id:Actor;room:Room;x:number;y?:number;z:number;action:string;carrying:boolean;seat?:string;seating?:string}[];
};
export const PHASE:Record<string,string>={letter_ready:'Letter sealed',carrying:'The Old Man is delivering your letter',director_received:'The Director has your letter',assembling:'The team has been summoned',working:'The four officers are working',courtroom:'Your result is being presented in court',paid:'Paid in play money'};

export async function api<T>(url:string,body?:unknown):Promise<T>{
  let response:Response;
  try{response=await fetch('/api/bureau'+url,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}
  catch{throw Error('Cannot connect to the office service. Please try again shortly.');}
  return readJsonResponse<T>(response,'The bureau is not answering. Please try again.');
}
export const bn=(number:number)=>new Intl.NumberFormat('en-IN').format(number);
