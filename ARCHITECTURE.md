# OFFICE.EXE architecture

The existing environment, simulation, narrative and audio work remain in place. The integration adds a skeletal cast, a Fiber/Rapier renderer and a persistent workforce service. The initial findings are recorded in [INTEGRATION_ASSESSMENT.md](INTEGRATION_ASSESSMENT.md).

## Runtime boundaries

```mermaid
flowchart LR
  Input[Player controls] --> Store[Zustand game store]
  Store --> Engine[Deterministic reducer and event queue]
  Engine --> NPC[Employee state machines and navigation]
  Engine --> View[Fiber scene and Rapier colliders]
  Engine --> Story[Existing story and Web Audio]
  UI[Assignment interface] --> API[FastAPI]
  API --> DB[(PostgreSQL)]
  API --> Director[Director orchestration]
  Director --> Research[Research Officer]
  Research --> Planning[Planning Officer]
  Planning --> Execution[Execution Officer]
  Execution --> QC[Quality Control]
  QC -->|revisions, maximum two| Execution
  Research & Planning & Execution & QC --> Gemini[One Gemini provider and key]
  API --> WS[WebSocket snapshots]
  WS --> Store
```

`src/game/model.ts` defines the authoritative `GameState`, actor state, event records and hearing case. `engine.ts` is a pure reducer: it reads no clock, random value, API or browser state. At 100 ms ticks it advances navigation, routines, reactions and deterministic metrics. A shift lasts 3,000 ticks or ends using **End workday**. A hidden browser tab or open art studio pauses the simulation.

The navigation grid searches around shared furniture bounds. The room graph supplies cross-room paths. Employees choose destinations and perform multi-phase routines, temporarily pause for conversations or incidents and resume afterward. Budho approaches Nyara; Kakkeshwar retrieves a ledger from the archive; Udo’s unsolicited inspections cause arguments even when the player is elsewhere.

`src/world/OfficeWorld.tsx` loads the existing environment GLBs and replaces their static actor roots with the separate cast. It uses capsule character controllers, simplified furniture colliders, smooth orientation, a follow camera with collision rays, distance-based gait timing, combined lower-body locomotion/upper-body gestures, facial targets and hand-held documents. Labels share the main React DOM root. The archive drawer animates from actual NPC or object state.

The simulation owns world coordinates. Rapier constrains rendered movement around colliders; it does not decide event outcomes. Navigation bounds include character clearance. Every object interaction first walks Nyara within the defined reach. Room changes are transitions between modular sets rather than a continuous building interior.

## Cast contract

`public/assets/cast/{id}.glb` contains a skinned mesh, a shared 30-joint vocabulary and 43 named animation clips. The six game identities are unchanged; `owl.glb` is used in the hearing. Nyara has a burgundy cap/waistcoat and indigo trousers, Budho an ochre waistcoat, Hijibijbij a green cap and scarf, Udo an indigo coat, Kakkeshwar feathered features and spectacles, and the Cat whiskers and a striped tail.

Facial targets are `Blink`, `MouthOpen`, `BrowAngry` and `Smile`. Start, stop, walking, running, turning, workplace activities and emotional reactions are separate exported clips. One-shot activities clamp at the final pose and transitions fade. Movement with a carried document combines leg and arm tracks; procedural look targets add head movement.

`art-source/bureau-world.blend` preserves the nine room collections and adds `CAST · articulated ensemble`. The cast is hidden by default in the environment file. `art-source/cast-showcase.blend` opens the cast review arrangement. Optional arm IK controls are editable Blender helpers with zero default influence. Runtime uses baked poses and flat-floor capsule grounding, rather than terrain-aware foot IK.

Cast geometry and environments use meshopt compression, shared materials and cached loading. The cast has small packed fabric-grain textures; rooms retain their weathered surface textures. Only the active room and its employees mount in the game. No commercial animation assets were downloaded or required.

## Workforce service

`backend/app.py` contains one provider adapter and four distinct instructions and structured output schemas:

| Role | Employee | Output and permissions |
|---|---|---|
| Research | Budho | Proposed source URLs, retrieved evidence, findings and citations; public HTTPS retrieval or optional Google Search |
| Planning | Hijibijbij | Steps, dependencies, measurable acceptance criteria and risks |
| Execution | Udo | Actual Markdown document, title and limitations; document output only |
| Quality | Kakkeshwar | Every acceptance criterion checked, explicit approval and revision requests |

The Director is ordinary orchestration code. It executes the dependency chain and permits at most two document revisions. Approval requires every planned criterion to be explicitly covered and passed. Completed execution/QC results are reused only for their matching revision after a failure. Completed research and plans are reused during resume.

Research defaults to `public_https_fetch`. Gemini proposes candidate URLs; the server resolves and checks each URL, blocks private network destinations, bounds redirects, page sizes and timeouts, and extracts actual text. Research receives those passages and can cite only successfully retrieved URLs. Proposed URLs and fetched evidence are distinguished in the record. Failed or inaccessible sources are recorded, rather than treated as evidence. The alternate `google_search` mode records grounding metadata but requires available Google Search quota. This project's live Search requests returned HTTP 429 during validation.

The provider has two concurrent request slots, a 75-second call timeout, up to three transient attempts, a 60,000-character input ceiling and a 4,200-token response ceiling. A task stops at 14 stage attempts or 60,000 recorded tokens. Two assignments execute concurrently; at most four can be active. A transaction lock prevents duplicate active prompts; request UUIDs provide submission idempotency. PostgreSQL stores the complete task document including inputs, output, stages, permissions, tool calls, token usage, reviews, failure state and deliverable. Restarted work becomes **interrupted** and requires an explicit resume.

Workers produce documents. They do not run generated shell commands, install software or claim tests were run. The QC officer reviews the report and its supplied evidence, rather than pretending to execute a test suite. Actual engine/browser/backend tests live under `tests/`.

WebSocket snapshots expose real task status. The game routes the active employee to the appropriate workstation and animation. Completion/rejection generates deterministic game events; approved tasks contribute productivity once per shift. The UI uses completed stages, never invented percentages.

## API and storage

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Database readiness, key configured, model and four role IDs |
| `GET /api/tasks` | Most recent 24 persisted assignments |
| `POST /api/tasks` | Assignment prompt and idempotent request UUID |
| `POST /api/tasks/{id}/resume` | Continue failed/interrupted work |
| `WS /api/ws` | Task snapshots and heartbeat |
| `POST /api/reports`, `GET /api/reports` | Upsert a day by session UUID and retrieve recent days |
| `GET/POST /api/dialogue` | Optional variations through the same Gemini provider |
| `GET /setup`, `POST /api/settings/gemini` | Local password field saving the key to `.env.local` |

The API binds to `127.0.0.1:8000`, Vite to `127.0.0.1:5173`, and workspace PostgreSQL to `127.0.0.1:55432`. Vite proxies `/api`, including WebSockets. PostgreSQL's local development cluster uses trust authentication on loopback; this configuration is for the user's computer, not a public deployment. The key is server-side, excluded from version control and never returned by the API. A public deployment needs authenticated users, restricted database credentials and TLS.

The hearing derives evidence and ruling from actual actions and event ancestry. It records productivity, chaos, pending events, attributed disturbances and the objective. The report is saved to PostgreSQL with a local last-report fallback, and can be downloaded as JSON. The personalized printable HTML certificate escapes user-entered names and uses the recorded ruling. The optional model cannot change the verdict.

## Validation and practical limits

`npm test` covers authoritative acceptance scenarios A, B, C, E, hearing evidence, collisions, worker assignments and deterministic replay. `npm run test:browser` exercises actual browser movement, camera input, interactions, every room, panels, report persistence, hearing progression and certificate download, and asserts no browser errors. `python -m tests.backend_workflow` uses a disposable PostgreSQL database and an explicitly mocked provider to check idempotency, distinct contexts, revisions, failures, resume and report storage. `scripts/live_workflow.py` separately runs the real sample assignment; a missing key, quota failure or unapproved result never passes it.

This is a stylized articulated diorama, with modular room transitions and authored workplace poses. It does not include photorealistic humans, continuous multilevel traversal, runtime terrain foot IK, motion capture, or autonomous execution of generated code. The physics dependency remains a large, cacheable bundle. The original studio remains available to compare the previous art work.
