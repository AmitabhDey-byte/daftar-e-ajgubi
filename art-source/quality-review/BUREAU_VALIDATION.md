# English interface, Bengali voice, haunted lighting

Validated locally on 17–18 December 2026. The user's latest correction supersedes the initial all-Bengali interface.

## Verified

- TypeScript and production Vite build pass. The existing large legacy physics-chunk warning remains.
- Nine engine/asset tests pass, including skinning, 43 animation clips and four neutral facial targets on all ten characters.
- Browser checks pass for the English primary interface, letter dialog, phone-sized layout, closing forms, real movement and adjoining-room travel. The two preserved prototype browser checks also pass.
- Backend tests pass against a disposable PostgreSQL database with an explicitly mocked model. They cover guarded letter phases, four worker contexts, revisions, persistent output, bilingual dialogue, cached requests and exactly-once fictional payment.
- The Godot headless workflow test passes physical letter delivery, telephone assembly, each required workplace, full court assembly, 10–20 second fights, the visible ghost and return home, with 180–240 second scheduling.
- The Godot MCP stdio server returned the running engine version and its real tool list.
- The actual commission `8018cb2d-e009-4f39-b97b-df27b4040852` completed real Gemini task `1fca915d-7385-491c-aca5-8ddf7efb34f3` through all four stages with approved QC. The court delivered its result and saved a five-play-rupee receipt, leaving 95. Evidence: `bureau-live-flow.json`. This is separate from mocked tests.
- Actual Gemini dialogue returned English captions and separate Bengali speech fields. Earlier saved Bengali-only lines received authored English captions while retaining the original Bengali speech.
- The real browser emitted `playing` for the Old Man's 5.76-second Bengali clip and the ghost's cached 2.04-second Bengali clip. Playback evidence is in `bureau-browser-voice.json`.
- Mirli/OmniVoice generated a non-empty 2.04-second WAV for the Bengali ghost warning, with successful job metadata and waveform validation. It is cached locally; initial CPU synthesis took about ten seconds. Longer first-time lines took around 20–25 seconds.
- The primary browser ran a real timed argument/ghost/return cycle. `haunted-fighting.png` and `haunted-ghost.png` capture it. The Accounts wardrobe was opened through proximity interaction and displayed actual persisted correspondence.

## Connected doors and telephone update

Nyara now starts in Bhootnath Lane. The front door leads to reception; the receptionist's greeting waits until Nyara enters. The shared building configuration is in `src/bureau/building.ts`. The corridor connects reception, Udo's main hall, Accounts, the archive and Byakoron's chamber. All nine environments are reachable by walking through reciprocal doorways. The Locations menu guides Nyara along physical paths instead of switching rooms immediately; WASD cancels the guide.

Doors have bevelled Blender leaf/panel/frame geometry, working hinges and closed-door collision. They share state on both sides and avoid automatically closing on an occupied threshold. Original Blender rooms and web exports are preserved; matching openings are cut in derived assets. The courier and officers use the same doorways. The hall has a readable directory and a working lamp switch.

Reception and the Director's chamber have rotary telephones with receiver and dial animation, local foley, extension selection, ringing, remote AI conversation and hang-up. Player calls cannot advance worker stages. `telephone-live-validation.json` confirms a real Gemini telephone reply with English captions and Bengali speech. The telephone browser test uses an explicitly scripted fixture for reliable UI checks; its screenshot is not evidence of a live model response.

The new `godot/tests/connections.gd` check passes reciprocal links, outside start, manual closed-door collision, all-room walking routes, hall interactions and telephone state changes. The existing delivery/assembly/court/chaos Godot test still passes. Both primary browser tests, backend integration checks, engine/asset tests and production build pass.

Review images: `connected-street-start.png`, `connected-corridor.png`, `connected-telephone.png` and `connected-byakoron.png`. Room changes use a brief fade at the door threshold; the room sets remain modular, rather than one continuously loaded building.

## Preserved art records

`new-cast.png` and `art-source/new-cast-showcase.blend` inspect the horned goat Director, green-bearded Old Man and ghost. The ear-pivot issue found in the first render was corrected on the existing mesh and source. Original rooms, cast, exports and pre-change Blender backups remain available.

`haunted-reception-english.png` shows English controls and deeper shadows. The earlier brighter `haunted-letter-handoff.png` is retained as a comparison. The ghost uses translucent cloth with separate dark facial materials; fog opacity was reduced after the first runtime capture.

## Letter error regression (18 December)

A 2,200-character letter reproduced an internal validation failure when the handoff added its English-output directive to the same 2,200-character worker field. That directive now lives in the worker instructions. The accepted 8–2,200-character range matches between letters and worker assignments, and the user's letter is preserved in full.

The shared HTTP reader handles plain-text, HTML, empty and malformed responses without leaking a JSON parser exception into the interface. Unexpected backend exceptions return a safe JSON error while retaining server diagnostics. A browser regression injects `Internal Server Error` during handover, checks that the letter remains intact, then verifies a successful retry. Twelve engine/asset/HTTP tests, backend integration including the maximum-length letter and JSON error response, the browser regression, and the production build pass.

The affected stored commission still contains the full 2,200-character letter in its `assembling` phase. Refreshing restores that phase and retries the idempotent worker handoff against the corrected backend; it does not require a new letter.

## Runtime limits

This is a modular diorama with authored skeletal animation and simplified collision, rather than continuous terrain or performance capture. Local speech is asynchronous; English subtitles remain available while it generates. OmniVoice uses a default voice with light pitch/rate treatment, not bespoke character voice clones. Its weights are licensed for this user-approved personal, non-commercial prototype. The web renderer uses animated shader fog.
