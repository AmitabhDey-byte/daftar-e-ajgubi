# OFFICE.EXE integration

## Play a shift

Use [README.md](README.md) to start the services, then open [the game](http://127.0.0.1:5173/). Clock in as Nyara. A shift lasts five simulation minutes, can end with **End workday**, and pauses while the tab is hidden or the art studio is open. The current architecture is documented in [ARCHITECTURE.md](ARCHITECTURE.md); the original contracts below remain available to collaborators.

- Click the floor, or use WASD or the arrow keys. Room buttons show the directly connected locations.
- Select a prop or employee in the scene or the sidebar. Use the displayed action, or press E for its primary action. Nyara walks into reach before acting.
- The dispatch docket starts in reception. File it at the seal in the Director’s Chamber through the corridor. Dropped items remain where they land, including after leaving and returning to a room.
- For a full chain, take the docket and wait in reception for Udo, Kakkeshwar, the Cat, and the telephone. Then carry the docket to the Main Hall and throw it with the ceiling fan on.
- At the bell, inspect the incident record, hear the verdict, or download the case JSON. No service or API key is required.

## Simulation interface

`src/game/model.ts` defines `GameState`, `GameEvent`, `EventRecord`, and `HearingCase`. `createGame()` and `gameReducer(state, command)` in `src/game/engine.ts` provide the local entry points. A tick is 100 ms. Given the same initial state and ordered commands and ticks, the reducer produces the same result. It does not read wall time or random values.

Queue order is earliest due tick first, then higher priority, then lower event ID. Delayed reactions carry the originating player action and the immediately preceding event. A resolved event has a tick and a chaos delta. The history also records reactions cancelled by a cooldown or a changed object state. The bell freezes further simulation and records any pending incidents. NPC routines and the office’s scheduled call use the same queue. The art renderer uses independent decorative dust.

`world.ts` owns the room graph, walkable areas, prop actions, NPC profiles, and world anchors. Positions use the Three.js floor plane in scene units. X increases to the right, Z increases toward the camera. Collider rectangles match major fixed furnishings. Directional input can interrupt an approach path. Travel buttons move Nyara to the connected room’s entrance.

## Art interface

`GameStageInput` in `src/game/stage.ts` is the renderer-facing contract. The game supplies actor positions and visibility, object anchors and state, door and fan state, chaos, and click callbacks. The GLBs are the same assets used by the art studio.

| Contract room | Blender GLB |
| --- | --- |
| `street` | `exterior.glb` |
| `reception` | `reception.glb` |
| `main_hall` | `main-hall.glb` |
| `accounting` | `accounting.glb` |
| `archive` | `archive.glb` |
| `directors_room` | `director.glb` |
| `corridor` | `corridor.glb` |
| `side_lane` | `side-lane.glb` |
| `tea_stall` | `tea-stall.glb` |

The actor IDs are `cat`, `kakkeshwar`, `hijibijbij`, `udo`, `budho`, and `nyara`. The studio retains the original `actor-` roots. Gameplay strips those roots and loads the skinned cast from `/assets/cast/`, with the expanded vocabulary in `model.ts` and the manifest. Expressions remain `idle`, `angry`, `surprised`, `happy`, and `talking`.

Doors and the main hall fan have independent GLB nodes. Other props are part of batched sets; the archive drawer has an animated runtime insert. Moved-item state appears on labels, carried documents or a brief effect. The Owl Judge has a skeletal model displayed during the hearing.

## Dialogue interface

`OfficeGame` accepts `onCaseReady(file)` and optional `hearingLines`. The callback is emitted once per completed shift. The same versioned data is available via **Download case JSON**. Consumers can use action IDs, event IDs, and parent IDs to cite the actual record.

`HearingCase` includes the participants, all player actions, resolved and cancelled events, pending incidents, affected employees, disturbed objects, chaos, objective status, the most ridiculous incident, and the verdict. `HearingLine` from `HearingPanel.tsx` accepts a hearing participant’s ID and plain text. Built-in testimony and player responses work in the offline game. Optional hosted witness remarks use the same case as context. See [STORY_AUDIO.md](STORY_AUDIO.md) for that integration.

The verdict score is 80% of player-caused chaos, plus 8 for each recorded fan break or telephone fall, plus 9 for a docket still missing at the bell, minus 12 for filing it. Scores of 14, 38, and 62 produce a warning, reprimand, and suspension respectively. A quiet shift can still have office activity and earn a dismissal.
