import { names } from '../Character';
import type { ActionRecord, EventRecord, EventType, HearingCase } from '../game/model';
import { OBJECT_IDS, prop } from '../game/world';
import { speak, type Line } from './dialogue';

export type Plea = 'explain' | 'concede' | 'question';
export type TrialBeat = { label:string; line:Line; evidence?:EventRecord };
const MATERIAL_EVENTS=new Set<EventType>([
  'DOCUMENT_MISSING','UDO_ACCUSATION','KAKKESHAR_ARGUMENT','CAT_ANGRY','TELEPHONE_FALLEN','FAN_BROKEN',
  'FILE_THROWN','ARCHIVE_DISTURBED','CHAIR_MOVED','TOTAL_CHANGED','NPC_DISTURBED','CIRCULAR_TYPED',
]);

function subject(action:ActionRecord | undefined) {
  const object=OBJECT_IDS.find(id=>id===action?.target);
  return object?prop(object).label.toLowerCase():undefined;
}

export function hearingEvidence(file:HearingCase) {
  return file.events.filter(e=>e.outcome==='resolved' && e.instigator==='nyara' && (e.chaosDelta>0 || MATERIAL_EVENTS.has(e.type)));
}

export function buildTrial(file:HearingCase):TrialBeat[] {
  const evidence=hearingEvidence(file);
  const principal=evidence.find(e=>e.id===file.mostRidiculousIncident?.id) ?? [...evidence].sort((a,b)=>b.severity-a.severity || a.id-b.id)[0];
  const source=file.actions.find(action=>action.id===principal?.actionId);
  const object=subject(source);
  const catIncident=evidence.find(event=>event.type==='TELEPHONE_FALLEN') ?? evidence.find(event=>event.type==='CAT_ANGRY');
  const list=Object.keys(names) as (keyof typeof names)[];
  const present=file.charactersAffected.filter(id=>list.includes(id)).length;
  const docket=file.objective==='docket_filed';
  return [
    {label:'Call to order',line:speak('owl_judge',`In re Nyara, probationer. The court has ${file.durationMs/1000} seconds on the record and one working eye. The other is reserved for appeal.`,'hearing')},
    {label:'Prosecution',evidence:principal,line:speak('kakkeshwar',principal
      ? `The ledger begins with ${object?'the '+object:'a recorded intervention'} and ends ${principal.type==='FAN_BROKEN'?'with a stationary fan':principal.type==='TELEPHONE_FALLEN'?'one desk short of a telephone':present>0?`with ${present} employee${present===1?'':'s'} affected`:'with a fresh entry in the incident register'}. ${docket?'The docket was filed. Enter that in Nyara’s credit column.':'I submit the corresponding entry, with the arithmetic attached.'}`
      : docket?'The docket reached the Director duly stamped. I can charge the accused only with punctuality, which is outside my department.'
        :'No disturbance is chargeable to Nyara. I have entered zero in both columns, at considerable administrative expense.','hearing')},
    {label:'Hostile witness',evidence:catIncident,line:speak('cat',catIncident?.type==='TELEPHONE_FALLEN'
      ? 'I did touch the telephone. It fell onto my floor from my desk. I fail to see where anyone else comes into it.'
      : catIncident?'My afternoon was interrupted. I submit the afternoon as Exhibit A. You may look at it from the door.'
        : 'Nobody disturbed my patch of sun. If you insist on taking evidence, take it somewhere cooler.','hearing','idle','idle')},
    {label:'Unreliable witness',evidence:principal,line:speak('hijibijbij',principal?.type==='FAN_BROKEN'
      ? 'The fan had been going round in circles all morning. Perhaps the circular mistook that for an invitation.'
      : principal?.type==='TELEPHONE_FALLEN'?'Perhaps the telephone was calling the floor. We should not assume that falling is always an accident of grammar.'
        : principal?'The trouble with a cause is that it arrives first and chooses the best chair. The effects have to stand in the corridor.'
          :'I saw nothing happen. It took the entire shift. Perhaps nothing is the hardest thing we do here.','hearing','happy')},
  ];
}

export function pleaLine(file:HearingCase,plea:Plea):Line {
  const evidence=hearingEvidence(file);
  const options:Record<Plea,string>={
    explain:file.objective==='docket_filed'
      ? 'I followed the instructions on the docket. The Director’s seal can confirm the end of the story.'
      : 'It was my first day, Your Honour. The instructions contradicted each other and I tried to oblige both.',
    concede:evidence.length
      ? 'I accept my part of the incident. May I have the correct form for admitting it?'
      : 'I admit to being present, Your Honour. I kept out of the incident register.',
    question:evidence.some(e=>e.parentId)
      ? 'I ask the court to distinguish what I did from what the office did afterwards.'
      : 'Is there an entry in the record that the court can put to me directly?',
  };
  return speak('nyara',options[plea],'hearing');
}

export function ruling(file:HearingCase,plea:Plea | null):Line[] {
  const findings={
    cleared:'The record supports no disciplinary charge. The bureau will keep its suspicions in a separate folder.',
    warning:'The record supports a warning. It is a small document, so I expect it to cause relatively little damage.',
    reprimand:'The recorded consequence exceeds the offence of having a first day. A reprimand will go in the file and the actual evidence will go beside it.',
    suspended:'Nyara will be removed from active paperwork. That ought to give the paperwork an opportunity to recover.',
  };
  const acknowledgment=plea==='question'?'The distinction is entered in the record.'
    : plea==='concede'?'The admission is entered. The form will follow.'
      : 'The explanation is entered in the record.';
  return [
    speak('owl_judge',`${acknowledgment} ${findings[file.verdict.code]}`,'hearing'),
    speak('owl_judge',file.verdict.consequence,'hearing'),
  ];
}
