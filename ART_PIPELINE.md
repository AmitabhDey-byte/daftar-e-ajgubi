# Calcutta Bureau of Impossible Affairs — Visual World Preview

Archived pre-integration art/studio documentation. Current game and backend setup is in [README.md](README.md).

The app opens in **OFFICE.EXE**, a 75-second office simulation. Clock in as Nyara, move with WASD or a floor click, and choose a prop or employee to interact. A disciplinary hearing uses the events from your shift. Open **Art studio** for the original scene and animation controls. See [GAME_INTEGRATION.md](GAME_INTEGRATION.md) for the gameplay, art, and hearing data interfaces.

The shift includes scripted dialogue, a playable testimony and response sequence, and a locally synthesized soundtrack. See [STORY_AUDIO.md](STORY_AUDIO.md) for the story, audio controls, optional hosted dialogue setup, and production tools.

A local React + TypeScript preview for an absurdist Bengali-literary-inspired world set in 1920s Calcutta. The scene is built from editable Blender geometry and shown with Three.js. It deliberately contains no full game engine, dialogue or story system, backend, event orchestration, or hosting integration.

## Run locally

```bash
npm install
npm run dev
```

Create and type-check a production build with `npm run build`. The dev server uses `http://127.0.0.1:5173` by default. The project uses Vite, React, TypeScript, Three.js, and plain CSS. Google Fonts are requested by the stylesheet, with local serif/monospace fallbacks if offline.

## Blender scene and exports

Open `art-source/bureau-world.blend` for the current editable scene. The shared diorama camera opens on the exterior. In the Outliner, switch visibility for the `ROOM · …` collections to inspect other sets. Each room has a corresponding GLB under `public/assets/3d/` for the React viewer.

The original generator is `scripts/build_scene.py`. The art pass runs against the archived original Blender file and stages its refreshed scene, GLBs, and comparison renders in `art-source/quality-review/`. To reproduce the art pass on Windows:

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background 'art-source\quality-review\bureau-world-before.blend' --python-exit-code 1 --python 'scripts\refine_bureau.py'
```

The pass adds textured plaster, dark teak, oxidized brass, green shutters, fabric and encaustic tiles, plus real signage and practical light fixtures. Blender renders use AgX, soft shadows, and localized dust volumes in selected interiors. The web viewer uses its own lightweight lighting and dust particles. Fixed GLB geometry is batched by material and meshopt compressed. Each Blender room retains separately editable pieces, and the web exports keep the actor, door, fan, steam, and leaf groups available for animation.

Matched camera comparisons are in `art-source/quality-review/`: `before-exterior.png`, `after-exterior.png`, `before-reception.png`, and `after-reception.png`. The cast uses stylized assembled meshes with procedural motion.

## What is in the preview

The opening scene is the bureau exterior at **17, Bhootnath Lane, off Park Street, Calcutta**. The masthead and captions identify **দপ্তর-এ-আজগুবি**, established in **1897**, and the motto **যাহা অসম্ভব, তাহাই আমাদের দৈনন্দিন কার্য।** The neighbourhood has an exterior, side lane, and tea stall; the bureau has six individually named rooms: reception, main hall, accounting, archive, Director's chamber, and corridor/staircase.

Six independently selectable 3D characters appear in each room. Expression choices are idle, talking, angry, surprised, and amused. Action choices are idle, walk, talk, argue, laugh, stumble, enter, exit, and react. The actions adjust each model's position and movement in the viewer; moods change the eye light and body response. Drag a character within the stage to reposition it. The selected character and action remain independent of the room selector.

The Blender-built room architecture and rebuilt props replace the painted stage backgrounds. Ambient dust, drifting leaves, steam, the corridor shadow, fans, lamp variation, and character motion respond to the global ambience toggle. Reception and corridor doors open and close in the scene. The visual effects remain local preview overlays, not game-engine or story events.

## Room set dressing

The locations use reusable 3D details: the exterior has a plaque, streetlamp, tea kiosk, awning, rickshaw, pedestrians, street cat, and overhead wires; the side lane has a doorway, wall light, bench, drain, and leaves; the tea stall has a counter, kettle, cups, steam, bench, and canopy. The bureau rooms contain counters, ledgers, telephones, chairs, clocks, typewriters, paper stacks, an abacus, filing cabinets, certificates, seals, numbered doors, portraits, and stairs. Existing painted backgrounds and image props remain in `public/assets` as references, not as the final 3D stage.

## Location IDs and scene assets

The nine location IDs and names remain stable. Their current Blender exports are:

| Location ID | Display name | Blender export |
|---|---|---|
| `exterior` | 17, Bhootnath Lane | `public/assets/3d/exterior.glb` |
| `side-lane` | The Side Lane | `public/assets/3d/side-lane.glb` |
| `tea-stall` | The Tea Stall | `public/assets/3d/tea-stall.glb` |
| `reception` | Main Reception | `public/assets/3d/reception.glb` |
| `main-hall` | Main Office Hall | `public/assets/3d/main-hall.glb` |
| `accounting` | Kakkeshwar's Accounting Room | `public/assets/3d/accounting.glb` |
| `archive` | Records Archive | `public/assets/3d/archive.glb` |
| `director` | Director's Chamber | `public/assets/3d/director.glb` |
| `corridor` | Corridor & Staircase | `public/assets/3d/corridor.glb` |

The earlier 1600×900 painted backgrounds are retained as visual reference files in their original folders. They are not loaded into the Three.js stage.

## Character art

Each transparent character illustration is retained as a design reference. Blender creates a separate named 3D actor root for each identity in every room export:

| Character ID | Display name | PNG path | Dimensions |
|---|---|---|---|
| `cat` | The Cat | `public/assets/characters/cat/cat.png` | 900×1350 |
| `kakkeshwar` | Kakkeshwar Kuchkuche | `public/assets/characters/kakkeshwar/kakkeshwar.png` | 900×1350 |
| `hijibijbij` | Hijibijbij | `public/assets/characters/hijibijbij/hijibijbij.png` | 900×1350 |
| `udo` | Udo | `public/assets/characters/udo/udo.png` | 857×1350 |
| `budho` | Budho | `public/assets/characters/budho/budho.png` | 897×1261 |
| `nyara` | Nyara | `public/assets/characters/nyara/nyara.png` | 900×1350 |

The PNGs remain available to compare silhouettes and clothing; they are not rendered as character planes in the 3D scene.

## React integration contract

- `src/Character.tsx` exports the cast names and types. Character PNGs remain reference art for the Blender meshes and as small portraits in the cast selector.
- `src/Scene3D.tsx` loads the room GLB, renders the cast, applies motion and mood changes, supports character selection and dragging, and animates scene details.
- `src/App.tsx` exports `Act`, `Fx`, `Room`, `rooms`, `RoomProps`, and `EffectOverlay`, and provides the full preview. `RoomProps` takes `{ kind, onDoor }`. `EffectOverlay` takes `{ effect, nonce? }`; increment `nonce` to replay the same effect while its prior animation is still mounted.
- Location buttons use DOM IDs `location-{locationId}`; the active section uses `scene-{locationId}`; cast selection buttons use `actor-{characterId}` and retain the `.cast-tile` class. The imported GLB roots use the same `actor-{characterId}` names for picking and movement inside Three.js.
- Expression controls expose `data-mood="idle|talking|angry|surprised|amused"`. Action controls expose `data-act="idle|walk|talk|argue|laugh|stumble|enter|exit|react"`. Effect controls expose `data-effect="papers|shake|dust|impact|ghost|spotlight|fall|entrance"`.
- Room, cast, mood, and action choices remain in React state. The Three.js scene reads these controls directly; the ambience switch pauses scene motion and dust movement.
- Effect styles are prefixed `.fx-{effect}`. The preview's React state clears a triggered effect after about 1.8 seconds. This is a presentation-only example; call the component with state you own when integrating elsewhere.
- Scene framing and effect styling live in `src/styles.css`; the 3D room loader and behavior live in `src/Scene3D.tsx`. Public URLs are rooted at `/assets/...`.

Example selectors for an integrating UI or test:

```js
 document.querySelector('#location-accounting');
 document.querySelector('#actor-hijibijbij'); // cast selector; the GLB root has the same name
 document.querySelector('[data-mood="angry"]');
 document.querySelector('[data-act="stumble"]');
 document.querySelector('[data-effect="papers"]');
```

The controls are wired to local React state for preview. They do not expose a global event bus or make promises about a game's event scheduler.

## Source and art direction references

- [Scanned Bengali *HaJaBaRaLa*](https://www.iopb.res.in/~somen/HJBRL/hjb_bng.pdf) — primary text and original book context.
- [Global Literature in Libraries Initiative: “A Topsy-Turvy Tale”](https://glli-us.org/2026/12/02/worldkidlit-wednesday-ha-ja-ba-ra-la-by-sukumar-ray/) — character and absurdist-story cues.
- [Open Magazine: “Gibberish Galore”](https://openthemagazine.com/lounge/books/gibberish-galore) — Kakkeshwar/Kuchkuche naming and translation context.
- [British Library, “Houses in Chowringhee Road, Calcutta”](https://searcharchives.bl.uk/catalog/041-003190484) — period architectural reference.
- [Places Journal: “Across the Threshold: Laura McPhee's Calcutta”](https://placesjournal.org/article/across-the-threshold-laura-mcphees-calcutta/) — North Calcutta architectural and courtyard context.
- [MCP for Blender](https://github.com/ahujasid/mcp-for-blender#quickstart) — upstream add-on and local Blender socket-server setup reference.

The character illustrations are original interpretive art informed by literary descriptions and period printmaking, not reproductions of specific historical illustrations. Some identities remain deliberately interpretive where the source text plays with their forms and roles.
