import voices from './voices.json';
import type { Person } from '../Character';
import type { Animation, EventRecord, EventType, Expression, GameState } from '../game/model';
import { NPC_IDS, WORLD, type Npc } from '../game/world';

export type Speaker = Person | 'owl_judge';
export type Category = 'conversation' | 'reaction' | 'argument' | 'complaint' | 'object' | 'story' | 'hearing';
export type Line = { speaker:Speaker; text:string; emotion:Expression; animation:Animation; category:Category };
export type Exchange = { id:number; lines:Line[]; replyTo?:Npc };
export const VOICES = voices;

export function speak(speaker:Speaker,text:string,category:Category,emotion:Expression='talking',animation:Animation='talk'): Line {
  return { speaker,text,category,emotion,animation };
}

const GREET:Record<Npc,readonly string[]> = {
  cat:['Take the draughty chair. The warm one is occupied by me.', 'I was here before the bureau. The bureau is something the landlord did afterwards.', 'You may greet me from the far side of this desk.'],
  kakkeshwar:['Name, department, and whether your appointment is an expense or a loss.', 'Put your name in the left column. Your doubts belong on the right.', 'If the figure will not balance, make room for the deficiency.'],
  hijibijbij:['They sent Tuesday down the corridor. I am waiting to see if it comes back as a person.', 'A new employee! The office must have grown a chair overnight.', 'A question always arrives before the answer. That is how it gets the better seat.'],
  udo:['New, are you? Good. You did not see who was here before me.', 'Ask Budho where it went. I have not yet decided what went missing.', 'I signed nothing. If there is a signature, it was there when I arrived.'],
  budho:['I wrote down where to find the forms. Give me a moment to find the note.', 'Oh, you are the new one. I was looking for the old one. Come, this chair is sound.', 'Look on the back of the form. That is where they put the part they hope you miss.'],
};

const INTERRUPT:Record<Npc,readonly string[]> = {
  cat:['Meow. That was the polite refusal.', 'Permission to make that noise is hereby withdrawn.'],
  kakkeshwar:['Your second interruption will be entered as a recurring liability.', 'Wait until the sum is wrong. Then you may interrupt to say so.'],
  hijibijbij:['You have interrupted me before I began. That is much more efficient.', 'Suppose an interruption is a tiny conversation with no place to sit.'],
  udo:['I was just about to object. Do not make me agree with you.', 'What now? No. Tell me first whose fault it is.'],
  budho:['I have forgotten what I was doing. That was nearly the answer.', 'One moment. If it rattled on the way in, it will rattle on the way out.'],
};

const ROUTINES:Record<Npc,readonly string[]> = {
  cat:['The sun has moved. This is a boundary dispute.', 'Babu, get your envelope out of my afternoon.', 'I can still hear that clerk. Close the clerk.'],
  kakkeshwar:['Two columns, forty-seven annas, and a cat with no receipt.', 'The expense is imaginary. The interest is not.', 'One rupee carried forward. Leave me a note if it comes back.'],
  hijibijbij:['The shadow has arrived ahead of its owner. How decent of it to hold our place.', 'If the clock hurries, is it late or are we?', 'Tuesday is in the corridor again. Has anyone signed for it?'],
  udo:['The queue was straight before Budho started counting it.', 'If anybody has borrowed my pencil, return the part that still writes.', 'I put the ink here for a reason. I shall remember the reason after you move it back.'],
  budho:['The missing note is in my pocket. Now I must find the pocket I was thinking of.', 'That machine only jams when it is working. I suppose that is useful to know.', 'I have found the other copy. You can tell because the stamp is on the back.'],
};

const REACTIONS:Partial<Record<EventType, readonly [Speaker,string,Category,Expression?,Animation?][]>> = {
  SHIFT_STARTED:[['nyara','Two instructions on my first morning. Surely one of them applies.','story']],
  DOCUMENT_MISSING:[['udo','The dispatch docket was lying right here. Ask the crow what he has carried forward.','complaint','surprised']],
  UDO_ACCUSATION:[['udo','Kakkeshwar, you have entered it as missing before anybody could find it!','argument','angry','argue']],
  KAKKESHAR_ARGUMENT:[['kakkeshwar','You have alleged a deficiency of one docket. Produce the docket so I can measure the deficiency.','argument','angry','argue']],
  CAT_ANGRY:[['cat','Out. You may take the argument with you.','reaction','angry','argue']],
  TELEPHONE_FALLEN:[['cat','The telephone may now wait downstairs.','reaction'],['kakkeshwar','If the line is still connected, charge the call to the floor.','complaint']],
  TELEPHONE_RINGING:[['cat','If that is for me, I am a rug.','reaction']],
  TELEPHONE_ANSWERED:[['nyara','Calcutta Bureau. If you are calling about a wrong number, you have the right office.','object']],
  FAN_BROKEN:[['budho','There is the missing circular. It has been signed by all three blades.','reaction','surprised','stumble']],
  FAN_SWITCHED:[['budho','The fan gets a rest when the cord is pulled. What is our arrangement?','object']],
  ARCHIVE_DISTURBED:[['nyara','The drawer says Tomorrow. Someone has already filed my complaint.','object','surprised']],
  CHAIR_MOVED:[['udo','It was facing the wall when I found it. Ask the wall.','complaint','angry','argue']],
  CIRCULAR_TYPED:[['budho','I found a carbon copy on the desk before you began typing. Shall I put it back?','reaction']],
  FILE_THROWN:[['nyara','My instructions said to send it on. They left the method to me.','object','surprised']],
  ITEM_RETURNED:[['nyara','Back where it belongs. I hope nobody has filed that space as vacant.','object']],
  TOTAL_CHANGED:[['kakkeshwar','An extra rupee has appeared. Nobody leaves until it can account for itself.','complaint','angry']],
  DOCKET_FILED:[['nyara','The stamp has approved my appointment. I hope the Director will be pleased when framed.','story','happy']],
  KETTLE_RATTLED:[['nyara','The tea is drawing. I wonder who it has drawn into this.','object']],
  DOOR_SWITCHED:[['hijibijbij','The door calls that side elsewhere. I have lived there. It looks exactly like here.','object']],
  RICKSHAW_BELL:[['nyara','A bell without a driver. At last, an office vehicle.','object']],
  LAMP_TAPPED:[['nyara','The lamp went out, dada. The shadow did not.','object','surprised']],
};

const REPLIES = {
  cat: ['May I borrow the chair in the sun?', 'Borrow the sun. Leave the chair.'],
  kakkeshwar: ['Which column is for the things I cannot find?', 'Put them under outstanding. That will give them something to do.'],
  hijibijbij: ['Where should I send Tuesday if it comes back?', 'Give it Wednesday’s address. Wednesday can explain the delay.'],
  udo: ['Shall I ask Budho what he saw?', 'Ask him quietly. I have already told the others what he saw.'],
  budho: ['Can we look for the note together?', 'Certainly. Start without me if you find it in my pocket.'],
} as const satisfies Record<Npc,readonly [string,string]>;

function choose(lines:readonly string[],id:number,recent:readonly Line[]) {
  for (let i=0;i<lines.length;i++) {
    const text=lines[(id+i)%lines.length];
    if (!recent.some(line=>line.text===text)) return text;
  }
  return lines[id%lines.length];
}

const isNpc=(id:unknown): id is Npc=>NPC_IDS.includes(id as Npc);

export function exchangeFor(event:EventRecord,state:GameState,recent:readonly Line[]): Exchange | null {
  if (event.outcome!=='resolved' || event.room!==state.room) return null;
  if(event.type==='EMPLOYEE_NOTICED')return {id:event.id,lines:[speak('budho','Ah, Nyara. I stood up to remember why I was sitting down. Have you found the dispatch docket?','conversation','talking','talk')],replyTo:'budho'};
  if (event.type==='NPC_ADDRESSED' || event.type==='NPC_DISTURBED' || event.type==='NPC_ROUTINE') {
    const id=event.type==='NPC_ROUTINE'?event.source:event.target;
    if (!isNpc(id)) return null;
    const pool=event.type==='NPC_ROUTINE'?ROUTINES[id]:event.type==='NPC_DISTURBED'?INTERRUPT[id]:GREET[id];
    const emotion=state.characters[id].emotion;
    return {id:event.id,lines:[speak(id,choose(pool,event.id,recent),event.type==='NPC_DISTURBED'?'complaint':'conversation',
      emotion==='idle'?'talking':emotion,emotion==='angry'?'argue':'talk')],replyTo:event.type==='NPC_ADDRESSED'?id:undefined};
  }
  if (event.type==='INSPECTED' && event.target && !isNpc(event.target)) {
    return {id:event.id,lines:[speak('nyara',event.note,'object')]};
  }
  if (event.type==='ITEM_TAKEN' && event.target==='tea_cup') {
    return {id:event.id,lines:[speak('nyara','One cup of cha on official time. I had better return the evidence.','story')]};
  }
  if (event.type==='ITEM_TAKEN' && event.target==='dispatch_docket') {
    return {id:event.id,lines:[speak('nyara','“Do not remove.” “Carry to the Director.” I shall carry it without removing it.','story')]};
  }
  const reaction=REACTIONS[event.type];
  if (!reaction) return null;
  const lines=reaction
    .filter(([id,text])=>(id==='owl_judge' || state.characters[id].room===event.room) && !recent.some(line=>line.text===text))
    .map(([id,text,category,emotion,animation])=>speak(id,text,category,emotion,animation));
  return lines.length?{id:event.id,lines}:null;
}

export function replyFor(id:Npc,kind:'ask'|'acknowledge') {
  const [question,answer]=REPLIES[id];
  return kind==='ask'
    ? [speak('nyara',question,'conversation'),speak(id,answer,'conversation','happy')]
    : [speak('nyara','Thik achhe. I shall make a note of it.','conversation')];
}

export const roomLabel=(id:GameState['room'])=>WORLD[id].label;
