import { OBJECT_IDS, PEOPLE } from './world';
import { TICK_MS, type EventType, type GameState, type HearingCase, type Verdict } from './model';

const absurdity: Partial<Record<EventType, number>> = {
  FAN_BROKEN: 20, TELEPHONE_FALLEN: 19, ARCHIVE_DISTURBED: 12, KAKKESHAR_ARGUMENT: 10,
  UDO_ACCUSATION: 8, FILE_THROWN: 7, TELEPHONE_RINGING: 3,
};

function decide(score:number): Verdict {
  if (score>=62) return { code:'suspended',score,label:'Suspended from active paperwork',consequence:'Nyara is transferred to the desk that only exists on alternate Thursdays.' };
  if (score>=38) return { code:'reprimand',score,label:'Formal reprimand',consequence:'Nyara must prepare three copies of the incident report, including one for the telephone.' };
  if (score>=14) return { code:'warning',score,label:'Written warning',consequence:'Nyara may resume duties after acknowledging receipt of the warning in triplicate.' };
  return { code:'cleared',score,label:'Charges dismissed',consequence:'Nyara is cleared for a second day. The appointment remains provisional.' };
}

export function compileCase(state:GameState): HearingCase {
  const events=state.eventHistory.filter(event=>event.outcome==='resolved');
  const evidence=events.filter(event=>event.instigator==='nyara');
  const damage=evidence.filter(event=>event.type==='FAN_BROKEN' || event.type==='TELEPHONE_FALLEN').length;
  const causedChaos=evidence.reduce((total,event)=>total+event.chaosDelta,0);
  const missing=['inventory','floor'].includes(state.objects.dispatch_docket.location);
  const credit=state.objective==='docket_filed'?12:0;
  const score=Math.max(0,Math.round(causedChaos*.8+damage*8+(missing?9:0)-credit));
  const actors=new Set(evidence.filter(event=>event.type!=='INSPECTED' && event.type!=='OFFICE_CHAOS_INCREASED')
    .flatMap(event=>[event.target,event.source]));
  const incidents=events.filter(event=>(absurdity[event.type] ?? 0)>0)
    .sort((a,b)=>Number(b.instigator==='nyara')-Number(a.instigator==='nyara') ||
      (absurdity[b.type] ?? 0)-(absurdity[a.type] ?? 0) || b.severity-a.severity || a.id-b.id);
  return {
    schemaVersion:1,durationMs:state.tick*TICK_MS,accused:'nyara',venue:'directors_room',
    roles:{judge:'owl_judge',prosecutor:'kakkeshwar',hostileWitness:'cat',unreliableWitness:'hijibijbij'},
    actions:state.actionHistory,events:state.eventHistory,
    pendingAtBell:state.queue.filter(event=>event.type!=='NPC_ROUTINE'),
    charactersAffected:PEOPLE.filter(id=>id!=='nyara' && actors.has(id)),
    objectsDisturbed:OBJECT_IDS.filter(id=>state.objects[id].disturbed),
    chaos:state.chaos,peakChaos:state.peakChaos,objective:state.objective,
    productivity:state.productivity,
    mostRidiculousIncident:incidents[0] ?? null,verdict:decide(score),
  };
}
