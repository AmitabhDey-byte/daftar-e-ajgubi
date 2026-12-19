# OFFICE.EXE story, dialogue, and audio

## Play it

Run `npm install` and `npm run dev`, then open [OFFICE.EXE](http://127.0.0.1:5173/). Clocking in starts the sound from a browser gesture. The header has a sound switch and a volume control. Open the **Bureau docket** anytime during the shift to read the current chapter and room complaint.

To see the complete hearing, pick up the dispatch docket in reception and allow the missing docket incident to unfold. Carry it into the Main Hall and throw it with the fan running. At the bell, advance through the prosecution and both witnesses, answer as Nyara, then hear the recorded verdict.

## Story and writing

- **First Day at the Bureau.** Collect the contradictory dispatch docket and take it to the Director’s seal. Greet the Cat, Udo or Kakkeshwar to hear competing interpretations of bureau procedure.
- **The Missing Docket.** The optional chain starts if Udo notices the empty counter. Return the docket or deliver it. Follow the accusation and the Cat’s response in the incident register.
- **The Case of the Suspicious Ceiling Fan.** Try the fan cord, speak to Budho, or find out what a loose circular does to a running fan.
- **The Unauthorised Tea Break.** Read the cup’s loan terms, borrow it, and return it to the tea stall. The chapters follow the player’s location and events.
- **Disciplinary Hearing.** The Owl Judge opens the case, Kakkeshwar and the witnesses respond to recorded exhibits, and Nyara chooses an answer. The engine rules from the record, with the penalty or clearance stated in the final ruling.

The room docket also carries miniature cases about the moon, a missing shadow, ownership of a sneeze, a salaried fish, and a Monday clock. `src/story/voices.json` defines vocabulary, relationships, personalities and recurring jokes. `dialogue.ts` supplies deterministic greetings, interruptions, routine chatter and replies. `trial.ts` adapts the hearing to the evidence. In a quiet run, the witnesses explicitly say there was no attributable disturbance.

## Hosted variations (optional)

FastAPI exposes `/api/dialogue`, proxied by Vite. It uses the same `GEMINI_API_KEY` and `GEMINI_MODEL` as the four officers. Configure through the local key setup page or `.env.local`; see [README.md](README.md). No second provider or key is required. The earlier `server/dialogue.mjs` adapter is retained as inactive historical work and is not mounted by Vite.

Once configured, **Hosted dialogue off** appears. Turn it on for short variations on direct interactions and supplementary witness remarks. Requests include bounded gameplay facts, relationships, recent lines and voice rules. They use validated output, the shared provider budget and a short frontend timeout. Scripted dialogue remains immediately available.

Scripted lines appear immediately. A timeout, refusal, unrecognized response, or unavailable endpoint leaves them in place. Hosted remarks never provide the verdict or control actions. A static copy of `dist/` runs the script and audio without the endpoint. A hosted deployment would need its own authenticated server integration for the optional route.

## Contracts

`GameState.eventHistory` and `HearingCase` are read-only inputs to the story layer. The model response contains character ID, plain text, expression, suggested animation, and category. The renderer can use a speaking, laughing, or arguing cue while the actor is idle or already speaking. The engine's active movement, reactions, event history and verdict stay authoritative. Nyara’s dialogue responses are presented in the transcript and do not change the score. [Game and art contracts](GAME_INTEGRATION.md)

## Sound

`src/audio/bureauAudio.ts` generates the score and all sound locally with Web Audio. Room layers include filtered rain, road rumble, distant vendor-like calls, room tone, fan motor noise, typewriter ticks, and occasional strange tones. The cue map covers paper, a falling file, phone, door, typewriter, footsteps, witness reactions, the hearing bell and the ruling. Character cues are brief synthesized reactions. The words are subtitled.

The original score cycles between a workday reed-and-pluck motif, a tense variation, and a court theme. The mix lowers ambience and music during dialogue. Volume and mute controls are available while playing. The art studio and hidden tab quiet the audio. No external sound files or music recordings are included. [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)

## Optional production tools

- **ElevenLabs hosted MCP** is the first option for producing optional Foley, music stems, and character voice takes to bring into the game as licensed assets. Generations use workspace credits. [ElevenLabs MCP](https://elevenlabs.io/docs/eleven-api/resources/mcp-server)
- **Context7 and Playwright MCPs** were used for library documentation and browser acceptance checks. They are development tools; the game does not depend on an MCP server at runtime.
- **Freesound** is useful for real rain, typewriter, and telephone recordings. Check the license on each sound and keep its attribution with the asset. [Freesound license FAQ](https://freesound.org/help/faq/#licenses)
