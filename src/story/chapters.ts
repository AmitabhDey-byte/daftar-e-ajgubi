import type { GameState } from '../game/model';
import type { RoomId } from '../game/world';
import { speak } from './dialogue';

const CIRCULATION:Partial<Record<RoomId,{headline:string;line:string}>>={
  reception:{headline:'Complaint against the moon',line:'The complainant requests that the moon lower its brightness after ten. It has declined to give a correspondence address.'},
  main_hall:{headline:'The disputed sneeze',line:'Two claimants arrived with a single sneeze between them. They may each keep one half, upon payment of the full fee.'},
  accounting:{headline:'The salaried fish',line:'A fish has claimed pay for attending its bowl all week. Check whether it was there in an official capacity.'},
  archive:{headline:'Missing shadow',line:'The owner last saw it at noon. The archive suggests looking under short absences.'},
  corridor:{headline:'The Monday clock',line:'The wall clock is accused of advancing faster on Mondays. It insists everyone else is slow.'},
  tea_stall:{headline:'Unauthorised tea break',line:'The tea break is not approved until the cup is returned. Please retain the cup until approval arrives.'},
};
export function storyFor(state:GameState) {
  const has=(name:GameState['eventHistory'][number]['type'])=>state.eventHistory.some(event=>event.type===name && event.outcome==='resolved');
  const tea=state.objects.tea_cup;
  const fan=state.objects.fan.condition;
  const chapter=state.caseFile?'Disciplinary Hearing'
    : state.room==='tea_stall'?'The Unauthorised Tea Break'
      : state.room==='main_hall'?'The Case of the Suspicious Ceiling Fan'
        : has('DOCUMENT_MISSING') && state.objective!=='docket_filed'?'The Missing Docket'
          : 'First Day at the Bureau';
  const task=chapter==='The Missing Docket'?'Return the docket to reception or gain the Director’s stamp.'
    : chapter==='The Case of the Suspicious Ceiling Fan'?(fan==='broken'?'The fan stopped. Its official status will be discussed at the hearing.':'Pull the fan cord and check whether the blades stop.')
      : chapter==='The Unauthorised Tea Break'?(tea.location==='inventory'?'Return the borrowed cup to the stall.':'Inspect the cup or borrow it for an unauthorised break.')
        : state.objective==='docket_filed'?'Your appointment is filed. The bureau has several outstanding complaints.'
          : 'Find the dispatch docket and take it to the Director’s seal.';
  const exhibit=CIRCULATION[state.room];
  return { chapter,task,exhibit, reading:exhibit?speak('nyara',exhibit.line,'story'):null };
}
