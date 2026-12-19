# Validation record

Validated locally on 17 December 2026. Current instructions are in [README.md](README.md).

| Check | Observed result |
|---|---|
| Production build | TypeScript and Vite production build pass. A warning remains for the separately loaded physics dependency size. |
| Engine and asset tests | Nine passing tests: seven skinned casts with neutral facial defaults, 43 real clips each, deterministic replay, Budho approach, archive retrieval/return, off-screen argument chain, independent metrics, workstation routing, collision/deceleration, hearing/certificate record. |
| Browser acceptance | Two passing Playwright scenarios: actual movement/camera/interaction/panels/hearing/download, and navigation across all nine environments. No browser errors in either scenario. |
| PostgreSQL integration | Dedicated throwaway database checks pass for missing-key behavior, duplicate submissions, four separate instructions, validated outputs, rejection/revision, failure/resume, deliverable and day-report persistence. Provider is explicitly mocked in these checks. |
| Real Gemini workflow | Assignment `345fba45-5429-455f-901f-fd548c764391` completed on the replacement key using `gemini-3.5-flash-lite`. Research, Planning, Execution and QC each ran real model calls. QC rejected the first document; revision 1 was approved. Two reviews and the final report are persisted. Recorded model usage totals 10,012 tokens. |

The live evidence and generated deliverable are retained locally under `art-source/quality-review` and excluded from Git along with the local PostgreSQL records. Run the live workflow script to generate evidence for a fresh installation.

Google Search grounding returned HTTP 429 for the configured project. Research now defaults to bounded public HTTPS page retrieval: actual fetched text, URLs, response status and retrieval times are persisted separately from model-proposed sources. The model was changed from Gemini 3.8 after quota/service failures. No billing settings were changed. Some unrelated source pages were inaccessible; those attempts remain failed in tool records. A successful model QC review establishes workflow completion, rather than a guarantee that every generated recommendation is correct.

Matched art comparisons are [before-cast.png](art-source/quality-review/before-cast.png) / [after-cast.png](art-source/quality-review/after-cast.png), [before-reception.png](art-source/quality-review/before-reception.png) / [after-reception.png](art-source/quality-review/after-reception.png), and [before-exterior.png](art-source/quality-review/before-exterior.png) / [after-exterior.png](art-source/quality-review/after-exterior.png). Browser captures are [playable-hall.png](art-source/quality-review/playable-hall.png) and [playable-hearing.png](art-source/quality-review/playable-hearing.png).

The delivered scope is a stylized articulated game prototype. Modular room changes, authored workplace poses and flat-floor grounding are implemented. Runtime terrain foot IK, motion capture and continuous staircase traversal are not. Optional editable arm IK controls are in Blender. The original artwork and studio controls remain available.
