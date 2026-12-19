# OFFICE.EXE — দপ্তর-এ-আজগুবি

A playable 3D office diorama at the Calcutta Bureau of Impossible Affairs, 17 Bhootnath Lane, 1924. **The primary game now runs in Godot, with English UI/subtitles and Bengali spoken dialogue through local Mirli/OmniVoice.** Nyara is you; the green-bearded Old Man carries your assignment to Director Byakoron Singh, who summons the existing four Gemini officers. See [BUREAU_GUIDE.md](BUREAU_GUIDE.md) for the current flow, controls, voice setup, validation and limitations.

The original React Three Fiber/Rapier game is preserved at [the original prototype](http://127.0.0.1:5173/?legacy=1). The historical gameplay and architecture notes below describe that version. Existing room art, cast and PostgreSQL records are preserved. FastAPI still powers the same four Gemini officers through one provider and key.

## Start locally

From PowerShell in this folder, after installing the local dependencies:

```powershell
.\scripts\start-office.ps1
```

Open [the game](http://127.0.0.1:5173/). The script starts missing services without duplicating running ones. For a fresh Windows setup with Node.js and Python installed, first run `.\scripts\setup-office.ps1`. Setup installs the pinned backend requirements, frontend packages and a workspace-local PostgreSQL 17.7 cluster. The cluster uses loopback port 55432 and local development trust authentication; do not expose it publicly.

The repository includes the editable Blender scenes, Godot source and compiled web game. Each installation creates its own database, API configuration and speech cache. Bengali speech on a fresh machine also requires the local [Mirli/Soundbox](https://github.com/mirli-ai/soundbox) service and OmniVoice model; see the [voice section of the bureau guide](BUREAU_GUIDE.md#voice-and-ai). Model weights and locally generated audio caches are excluded from Git.

To run services in separate terminals:

```powershell
# Database, when stopped
.\.local\postgres\pgsql\bin\pg_ctl.exe -D .local\pgdata -l .local\postgres.log -o '-p 55432 -h 127.0.0.1' start
# API terminal
.\.venv\Scripts\python.exe -m backend.run
# Web terminal
npm run dev
```

## Gemini configuration

Use the local [password field](http://127.0.0.1:8000/setup), or set `GEMINI_API_KEY` in `.env.local`. The key remains server-side, is excluded from version control and is never returned by the API. Do not use a `VITE_` prefix. [`.env.example`](.env.example) lists the supported variables without a credential.

The configured model is `gemini-3.5-flash-lite`; `GEMINI_MODEL` changes it centrally. Restart the API after changing the model. Saving through the key setup page applies a key immediately. Research defaults to `public_https_fetch`: Gemini proposes relevant URLs and the server retrieves actual public page text before extracting findings. `GEMINI_RESEARCH_TOOL=google_search` selects Google grounding when the project's quota permits it. During integration, text generation worked while Google Search grounding returned HTTP 429; no billing changes were made.

The officers have distinct instructions, inputs and validated outputs: Budho researches; Hijibijbij plans; Udo writes; Kakkeshwar reviews. The Director manages dependencies and permits at most two revisions. Failed work stays failed until resumed. No synthetic report substitutes for a Gemini result. Workers produce documents and do not execute generated shell commands.

## Original prototype controls

Clock in, then use:

| Control | Action |
|---|---|
| WASD / arrows | Walk relative to the camera |
| Shift | Run |
| Right mouse drag / scroll | Rotate the camera / zoom |
| E / F | Act on the selected target / inspect |
| Tab / J | Employee and task interface / journal |
| Room buttons | Travel to connected environments |

Select a prop label or employee. Nyara walks into reach before interacting. Collect the dispatch docket in reception and file it at the Director's seal through the corridor. Employees continue work in other rooms. Routines include writing, archive trips, searching, carrying ledgers, typing, approaching the player and starting arguments.

Submit this through **Tasks → Submit to Director**:

> Research three possible ways to improve the bureau's document management system and prepare a recommendation report.

The panel shows actual stage output, tool records, token usage, reviews, errors and the downloadable report. Workers travel to their workstations while their backend stage runs. Tasks and reports survive API restarts. Restarted active assignments become interrupted and can be resumed.

Productivity and chaos are independent. Approved assignments and paperwork increase productivity; incidents increase chaos. Both can be high. A shift lasts five simulation minutes, pauses in hidden tabs or the art studio, and can end immediately with **End workday**. Advance through the hearing, respond as Nyara and hear the deterministic ruling. Download the case JSON and personalized printable certificate. Day reports save to PostgreSQL with a local fallback.

Sound is synthesized locally and starts from the Clock in gesture. Optional hosted dialogue uses the same Gemini adapter and cannot change game history or verdicts. See [STORY_AUDIO.md](STORY_AUDIO.md).

## Blender and visual review

- `art-source/bureau-world.blend`: editable room collections plus the new `CAST · articulated ensemble`. Existing rooms and original actors are preserved; the new cast collection is hidden in this environment layout.
- `art-source/cast-showcase.blend`: opens the new cast for inspection. Select armatures, inspect NLA tracks, or enable optional arm IK constraints for posing.
- `public/assets/3d/`: nine refined, textured environment GLBs.
- `public/assets/cast/`: seven skinned GLBs, each with 43 clips and four facial targets. The manifest records the inventory.
- `scripts/rig_cast.py`, `finish_cast.py`, `cast_showcase.py`: reproducible cast generation, finishing and matched review renders.

Matched comparisons in `art-source/quality-review/` include `before-cast.png` / `after-cast.png`, `before-reception.png` / `after-reception.png`, and `before-exterior.png` / `after-exterior.png`. Browser captures are `playable-hall.png` and `playable-hearing.png`. The [original art documentation](ART_PIPELINE.md) is retained as historical studio reference. **Art studio** still opens the previous inspection controls.

## Verify

```powershell
npm run build
npm test
npm run test:browser
.\.venv\Scripts\python.exe -m tests.backend_workflow
.\.venv\Scripts\python.exe scripts\live_workflow.py
```

Browser tests use installed Chrome and the local API/database. They check movement, collision, camera input, interactions, panels, all rooms, persisted hearing reports and certificate download, and assert no browser errors. Engine tests check deterministic scenarios and metric consistency. Backend integration tests use an explicitly fake provider in a temporary database. The separate live script runs the actual sample, saves `art-source/quality-review/live-workflow.json` and fails on missing credentials, quota errors or unapproved output. Pass an assignment UUID to resume an existing failed run.

This is a stylized game prototype with modular room transitions, authored skeletal poses, carried props and flat-floor grounding. Runtime terrain foot IK, motion capture and continuous multilevel traversal are not implemented. The physics bundle is large and loaded separately. See [ARCHITECTURE.md](ARCHITECTURE.md) for boundaries and limits.
