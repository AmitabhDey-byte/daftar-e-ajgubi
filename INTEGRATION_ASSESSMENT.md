# Integration assessment

Inspected the current files, GLB JSON, simulation, dialogue adapter, and local services before this pass.

The five largest weaknesses were the absence of skeletal rigs/clips, limited character geometry and expressions, a fixed camera/player presentation, employees restricted to a few routine points, and no persistent execution service behind the proposed AI workforce. Those five areas were addressed while retaining the refined room assets and working narrative/audio.

| Area | Observed state | Integration work |
| --- | --- | --- |
| Existing art | Nine refined room GLBs and editable bureau-world.blend, with textured architecture and modular props | Reuse room assets and author a separate articulated cast collection |
| Characters | Reception and main hall exports contain six actor groups, zero skins, and zero animation clips | Add armatures, jointed geometry, fingers, facial detail, and reusable named animation clips |
| Renderer | Three.js WebGL scene, fixed diorama camera, root motion and picking | Add React Three Fiber game renderer, Rapier collider world, and third-person camera |
| Navigation | Deterministic grid routes with static furniture bounds | Add acceleration, running, actor separation, destination-based routines, cross-room schedules, and interaction animation phases |
| Simulation | Pure reducer, delayed event queue, meaningful causal history, 75-second hearing | Retain event semantics and add productivity, autonomous incidents and daily reports |
| Narrative/audio | Scripted voices, personalized hearings, browser synthesis, optional OpenAI route | Reuse voices, audio and hearing UI with the shared Gemini service |
| Workforce | No persistent task workflow | Add FastAPI, PostgreSQL, WebSocket updates, a shared Gemini adapter and four role-specific workers |
| Local services | Python available. PostgreSQL and Docker absent. No Gemini credential name found in the process environment on initial inspection | Set up a workspace-local PostgreSQL instance. User is configuring the Gemini key for live validation |

The runtime boundaries are the existing GameState and HearingCase, a cast animation vocabulary, the shared room IDs, and a versioned workforce API. Model output produces proposed documents and reviews. Deterministic simulation controls movement, incidents, metrics, and rulings.

The final architecture is in [ARCHITECTURE.md](ARCHITECTURE.md), with run instructions in [README.md](README.md) and validation evidence in [VALIDATION.md](VALIDATION.md).
