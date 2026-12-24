# OFFICE.EXE · দপ্তর-এ-আজগুবি

A haunted office adventure set in Calcutta, 1924. You play **Nyara**, a visitor with an assignment for the Bureau of Impossible Affairs. Hand over a letter, watch four officers tackle it, and collect their report in office court. The game combines a walkable Godot diorama with real AI-assisted work, English subtitles, and Bengali voices.

![Nyara on the tram tracks outside the shops in Bhootnath Lane](art-source/quality-review/detailed-bhootnath.png)

## Run in VS Code

Open the project folder in VS Code and use a **PowerShell** terminal. On a fresh Windows checkout with Node.js and Python installed, run setup once. It installs the frontend and Python dependencies and initializes the local PostgreSQL database.

```powershell
.\scripts\setup-office.ps1
.\scripts\start-office.ps1
```

On later runs, use only `.\scripts\start-office.ps1`. It opens the game and starts any missing local services. [Play OFFICE.EXE](http://127.0.0.1:5173/)

Set your **Gemini API key** through the local setup page or in `.env.local` using `.env.example` as a template. Gemini is required to complete a real assignment. The key is read server-side. [Open Gemini setup](http://127.0.0.1:8000/setup)

Bengali speech uses a separate local Mirli/Soundbox service with OmniVoice. The startup script starts the service when it finds an existing workspace installation. Install the voice service and model separately on a fresh machine. Game effects and English subtitles are available independently of speech synthesis. [Voice configuration](BUREAU_GUIDE.md#voice-and-ai)

## How to play

1. Click **Begin the day** to start in Bhootnath Lane. Enter reception and hand an assignment letter to the Little Old Man.
2. Choose **Follow the letter** to see him deliver it to Byakoron Singh. The Director summons the four officers by rotary telephone and sends them to their desks.
3. Explore while the assignment runs. Walk through the market, order tea from Haripada, try the office telephones, or use the stairs to reach the washroom and terrace.
4. The first brawl is scheduled for one minute after work is assigned. The Office Ghost interrupts the quarrel and sends the officers back to their desks. Later brawls are spaced three to four minutes apart during active work.
5. After the report passes review, select **Attend the court**. Read the result and pay **five play rupees**. The correspondence wardrobe in Accounts keeps your letters, reports, receipts, and conversations.

Try this assignment for a demo.

> Compare three ways the bureau could stop losing case files. Recommend one approach and include a short rollout plan with risks and success measures.

| Officer | Workplace | Assignment stage |
| --- | --- | --- |
| Budho | Bhootnath Lane | Researches the problem and gathers evidence |
| Hijibijbij | Side Lane | Plans the report |
| Udo | Main Hall | Writes the deliverable |
| Kakkeshwar Kuchkuche | Accounts | Reviews the draft and requests revisions if needed |

An interrupted or failed assignment can be resumed from the objective panel. Approved reports and receipts survive a restart.

### Brahmadaitya’s punishment

- After the officers start work, Udo offers to hurry the file for **two play rupees**. Send Mechho Bhoot with the money or ignore the offer. Either choice lets you report Udo.
- Before paying the court fee, choose **Visit the washroom upstairs**, or walk through the upper landing door. If you only hear the dripping tap, step out and return. Brahmadaitya appears by the third eligible visit. If a brawl is already on screen, the encounter waits for the cutaway to end.
- Choose **Tell him about Udo’s bribe**. Nyara explains what happened, then the camera cuts to the Main Hall for 16 seconds. **Hold the left mouse button and sweep side to side** to build the whirlwind while *Humbaa Humbaa* plays.
- If you reload after filing the report, return to the washroom before paying the court. Choose **Replay Brahmadaitya’s verdict** to see the scene again. Replaying leaves your play money and report unchanged.

### Controls

| Input | Action |
| --- | --- |
| WASD / Shift | Walk / run |
| Right mouse drag / scroll | Rotate / zoom the camera |
| E | Use a nearby door, prop, seat, or character |
| M | Open **Locations** and walk to a connected room |
| Esc | Close the current panel |
| Fullscreen icon | Fill the display for a projector or HDMI screen |

The music and sound buttons are separate. The sound button also controls the door jumpscares and punishment audio.

## Project layout

| Path | Purpose |
| --- | --- |
| [`src/bureau`](src/bureau) | React interface, dialogue, and the Godot bridge |
| [`godot`](godot) | 3D world, navigation, character animation, and encounters |
| [`backend`](backend) | FastAPI, Gemini worker orchestration, PostgreSQL, and voice streaming |
| [`art-source`](art-source) | Editable Blender scenes, rigs, and visual comparisons |
| [`public/godot`](public/godot) | Playable Godot web export served by Vite |
| [`tests`](tests) | Browser, frontend, and backend workflow checks |

Live research defaults to fetching public sources proposed by Gemini. The worker pipeline checks stage outputs and lets quality review request up to two revisions. Dialogue and speech use a local bank and cache for common lines, with streamed Bengali speech for new replies.

## Build and verify

```powershell
npm run build
npm test
npx playwright test tests/browser/incident.spec.ts
.\.venv\Scripts\python.exe -m tests.backend_workflow
```

The incident browser tests exercise the web export and use a saved-letter fixture. The backend workflow test uses a mock provider with a disposable database. After changing Godot source, install the local Godot executable and web template, then run `npm run build:world` to refresh the web export before building the frontend.

The original React Three Fiber prototype is still available at [/?legacy=1](http://127.0.0.1:5173/?legacy=1). See the [Bureau guide](BUREAU_GUIDE.md) for detailed gameplay and asset builds, [art pipeline](ART_PIPELINE.md) for the Blender workflow, and [architecture notes](ARCHITECTURE.md) for the original prototype.
