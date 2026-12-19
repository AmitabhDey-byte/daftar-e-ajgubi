import type { GameState } from '../game/model';
import { VOICES, type Exchange, type Line } from './dialogue';
import { storyFor } from './chapters';

export function ScriptLines({lines}:{lines:readonly Line[]}) {
  return <ol className="hearing-lines dialogue-lines">
    {lines.map((line,index)=><li key={index}><b>{VOICES[line.speaker].name}</b><p>{line.text}</p></li>)}
  </ol>;
}

export function Subtitles({exchange,onReply}:{exchange:Exchange|null;onReply:(choice:'ask'|'acknowledge')=>void}) {
  if (!exchange) return null;
  return <section className="office-subtitles" aria-label="Office dialogue">
    <div aria-live={exchange.replyTo?'polite':'off'}><ScriptLines lines={exchange.lines}/></div>
    {exchange.replyTo && <div className="dialogue-choices">
      <button className="office-secondary" onClick={()=>onReply('ask')}>Ask a question</button>
      <button className="office-secondary" onClick={()=>onReply('acknowledge')}>Acknowledge</button>
    </div>}
  </section>;
}

export function StoryPanel({state,onRead}:{state:GameState;onRead:(line:Line)=>void}) {
  const story=storyFor(state);
  return <details className="bureau-docket">
    <summary>Bureau docket <span>{story.chapter}</span></summary>
    <p>{story.task}</p>
    {story.exhibit && <div className="docket-exhibit">
      <b>{story.exhibit.headline}</b><p>{story.exhibit.line}</p>
      {!!story.reading && <button type="button" className="office-secondary" disabled={state.phase!=='shift'} onClick={()=>onRead(story.reading!)}>Read complaint</button>}
    </div>}
  </details>;
}
