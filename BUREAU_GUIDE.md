# The current bureau

Open http://127.0.0.1:5173 after running `scripts/start-office.ps1`. This starts missing local PostgreSQL, FastAPI, Vite and the installed Mirli service. No key belongs in the browser. The earlier game remains at `/?legacy=1`.

## Play

- You are Nyara and start in Bhootnath Lane. Walk to the bureau front door, press **E** to open it, and walk through into reception. The Little Old Man approaches you only after you enter. Write an assignment in his letter form.
- Watch him receive the sealed envelope and carry it through the corridor. **Follow the letter** makes Nyara walk the route to the Director's chamber; WASD takes back manual control.
- Byakoron Singh receives it and telephones Budho, Udo, Hijibijbij and Kakkeshwar. Their physical arrival starts the real four-stage backend assignment.
- Budho researches in Bhootnath Lane; Udo produces the document in the main hall; Hijibijbij plans in the side lane; Kakkeshwar reviews in Accounts.
- The first argument begins one minute after Byakoron distributes work during active play. The staff start gathering beforehand so they can reach the Main Hall. Later arguments keep their random three-to-four-minute intervals. The Main Hall cutaway shows all four officers trading shoves and flinging paperwork for 10–20 seconds. The Office Ghost confronts them with its Bengali warning, then the game returns to Nyara. The officers return to their actual workplaces.
- Once the real task is approved, everyone assembles in the Director's chamber for court. **Attend the court** walks you there through the connected rooms. Read the actual result, then pay five fictional play rupees. A unique payment record prevents repeat charges.
- In Accounts, approach the wardrobe at the rear left and press **E**. It contains saved assignments, downloadable results, receipts and your Director correspondence.

WASD walks, Shift runs, right-drag rotates the camera, and the wheel zooms. **M / Locations** lists the actual doors from your location. Selecting one guides Nyara to it and through it using the same navigation as manual movement. **E** operates nearby doors, the telephone, hall directory and lamp switch, talks to a character, or opens the wardrobe. Escape closes a page. All written controls, subtitles and default reports are English. NPC speech is Bengali; the decorative Bengali seal is intentional.

The corridor is the main office connection: reception, main hall, Accounts, archive and Byakoron's chamber have labelled doors on different walls. A two-flight staircase reaches the upper landing, with doors to the staff washroom and terrace. Choose **Upper Floor Landing** in Locations to walk the complete staircase; the return route descends both flights. On the upper stair platform, **E / Walk downstairs** also guides the descent. Doors swing on hinges, block passage while closed, share their open state across both sides, and close automatically when the threshold is clear. NPCs use the same doors. The building uses modular room loading with a short doorway fade; it is not one continuously loaded open-plan map.

Office rooms now have four enclosing walls, closed sash windows and ceiling geometry. Walls facing the camera and the roof use a cutaway view for play. The street backdrop is hidden indoors. Outside, a wider bureau frontage, both rows of shops, market stalls, tram rails and animated pedestrians surround Bhootnath Lane. The road and lane share one level collision surface, so you can walk back from the road. The terrace overlooks the street from above.

Approach a reception chair or the side-lane / terrace benches and press **E** to sit. **E** or WASD stands again; seats are reserved so two people cannot use one place. Gopal uses a reception waiting chair, while Udo and Kakkeshwar sit at their desks and leave to follow work routines. Haricharan and Molina tend the records archive. Three additional visitors and staff walk the corridor.

Haripada serves physical cups from his detailed tea cart. Approach the counter and press **E** to order, then **E** to drink. If you leave during service, he leaves the cup on the counter for collection. The washroom tap and cistern chain also respond to **E**. Potted ferns appear throughout the building and on the terrace.

Brahmadaitya and Mechho Bhoot roam the office and lanes. They periodically levitate a register and juggle three silver fish, with matching reading, raised-arm and laughing poses. They wear different demonic masks. The office ghost still ends the timed arguments.

## Two rupees and a rooftop secret

- After Byakoron assigns the four desks, Udo asks for two play rupees. Choose **Call Mechho Bhoot** and then **Slip him Rs. 2** to pay, or ignore him. You can reopen the offer from the objective. The courier carries two coins. Udo walks and types faster in the simulation. The real assignment still runs through all four stages at the provider's speed.
- Until you pay the court, visit the upstairs washroom. Brahmadaitya has a 58% chance of appearing on either of the first two visits and appears on the third visit in the same play session. If the tap is dripping, leave and re-enter. If a brawl cutaway is playing, the encounter can start as soon as the warning ends. You can tell him about Udo with or without paying the bribe. The server remembers the payment and complaint per letter. It reserves five rupees for the court.
- Choose **Tell him about Udo’s bribe**. Nyara explains in Bengali and the camera cuts to the Main Hall for 16 seconds. Hold the left mouse button and sweep repeatedly to send Udo and the paperwork flying. The sound toggle covers the supplied recording as well as voices. The clip in `public/udo-humbaa.mp3` starts at seven seconds to synchronise the beat and fades at the end. Nyara returns to the washroom.
- If you reload with a reported assignment that you have yet to pay for, Brahmadaitya appears on your next washroom visit. Choose **Replay Brahmadaitya’s verdict** to run the cutaway again using the saved complaint.
- On the terrace, walk straight toward the rear parapet, then turn left and walk behind the iron water tank. Nalin and Charu are two adult staff members. The surprise plays once per game load, independently of the letter.

Reception and the Director's chamber have working rotary telephones. Pick up a receiver with **E**, select an extension, enter your question and call. The dial animates and the selected officer answers remotely through the existing AI dialogue provider. English subtitles and Bengali voice remain separate. Hanging up puts the receiver back and releases the line. Byakoron's automatic summons still controls the worker workflow; a player phone conversation cannot start or complete worker stages.

## Music

The Bhootnath Lane theme loops after **Begin the day**. Use the note icon beside the sound control to mute the score while keeping voices and effects. The score is quieter indoors and under dialogue, and fades out during the ghost warning and Udo’s punishment.

The installed track is an original 54-second arrangement. The score source is `scripts/compose_bhootnath.py`, which uses NumPy to render stereo WAV. The browser plays the Vorbis export in `public/audio/bhootnath-lane.ogg`.

## Voice and AI

Gemini produces separate `text` (English) and `spoken_text` (Bengali) fields. The latter goes to the local Soundbox/Mirli HTTP service at port 17494. Missing AI produces explicitly labelled **Office script** lines, never a fabricated worker result. The ghost's warning is an authored line. Dialogue cannot advance the authoritative task or pretend an unfinished report is ready.

OmniVoice Q8 weights (1.35 GB) and the official Windows CPU audio.cpp runtime are installed under `.local`, with a workspace-local Mirli data directory. The user approved their CC-BY-NC restriction for this personal non-commercial prototype. The local bank answers greetings, small talk, and routine office scenes immediately. Bengali WAV files are cached in `.local/bureau-audio` and reused after a restart. A custom question can still get a Gemini reply. New speech plays phrase by phrase as Mirli delivers it, then the complete line is saved for replay. The first uncached phrase still takes time on the CPU. Charu, Nalin, and Brahmadaitya use distinct voice designs. The rooftop lines and the washroom encounter are pre-rendered. The rooftop scene advances after each line and a short pause. Continue skips the pause.

The local Godot MCP package is installed and verified with `node scripts/godot_mcp_check.mjs`. This proves the local stdio server works; it does not dynamically register a new connector in Codex. Mirli runs from the requested Soundbox repository (now named Mirli). This implementation uses its local HTTP API.

## Art and build

The original `.blend` and nine room assets are preserved. New rigged `byakoron`, `old_man` and `ghost` exports each have 43 clips and four facial targets. `art-source/new-cast-showcase.blend` and `art-source/quality-review/new-cast.png` provide a separate inspection scene. The main source is `art-source/bureau-world.blend`; its backup before the new cast is in `art-source/quality-review`.

`godot/` contains the world, navigation, actor, cycle and JavaScript bridge code. Existing compressed web GLBs are converted to dense, uncompressed Godot imports under `godot/assets`; originals remain intact. The single-threaded Compatibility web export is under `public/godot/`.

Run `npm run build:world` after changing Godot code or assets, then `npm run build`. After moving doorways in `src/bureau/building.ts`, first run `npm run build:interactive-art` to cut the matching derived room openings and export the bevelled door/telephone props. `art-source/interactive-props.blend` and `art-source/quality-review/interactive-room-exports` hold these derived assets; the original main scene and public room GLBs stay intact. The local Godot executable and web template must be present. `scripts/acquire_godot.py` records their official release source; `scripts/acquire_audio_runtime.py` records and verifies the official CPU runtime download.

`npm run build:building` rebuilds the opposite shops, enclosing walls, two-flight staircase, upper rooms, terrace, plants and ghost props, then exports Godot. `art-source/office-building.blend` is the editable module library; `art-source/neighbourhood.blend` holds the street and furniture, and `art-source/neighbourhood-cast.blend` holds the eight additional people and folklore spirits. Run Godot web export on its own: simultaneous Godot processes can collide over its Windows temporary `project.binary` file and create an unusable package.

The lighting now uses subdued cool ambient light, small warm desk pools and deep shadows. Captures `haunted-reception-english.png` and `haunted-director-court.png` show the new treatment; the earlier brighter `haunted-letter-handoff.png` is retained for comparison. Scene geometry remains modular and uses the existing simplified navigation and collision bounds. Camera framing is consistent between rooms, with user orbit controls.

The two new actors are in `art-source/terrace-staff.blend`. The 20-character review is in `art-source/detailed-ensemble.blend` and `art-source/quality-review/ensemble-detail.png`. The base GLBs remain available in `public/assets/cast`. `scripts/tailor_cast.mjs` binds one additional vertex-coloured mesh to each rig during Godot preparation. Change the patterns there, then run `npm run build:world`. The Blender review can be regenerated by running `scripts/detailed_showcase.py` in background mode. `npm run build:neighbourhood` rebuilds both staff sets, the street and building. `.venv/Scripts/python.exe -m scripts.prime_bureau_voices` fills the routine speech cache. `.venv/Scripts/python.exe -m scripts.prime_scene_voices` renders the rooftop and washroom lines. Run each while the local voice service is running.

Visual research included [Chowringhee Street, Calcutta](https://sarmaya.in/objects/photography/chowringhee-street-calcutta/), the [V&A introduction to kantha](https://www.vam.ac.uk/articles/kantha-a-south-asian-quilting-tradition) and the [India Handloom Brand Jamdani reference](https://www.indiahandloombrand.gov.in/pages/downloadFile/jamdani-cotton-saree.pdf#page=1). These informed the balcony and shop proportions, embroidery and woven borders. No photographs are bundled.

## Checks

```powershell
npm run build
npm test
npm run test:browser
.venv/Scripts/python.exe -m tests.backend_workflow
.local/tools/godot/Godot_v4.8-stable_win64_console.exe --headless --path godot --script res://tests/workflow.gd
.local/tools/godot/Godot_v4.8-stable_win64_console.exe --headless --path godot --script res://tests/connections.gd
.local/tools/godot/Godot_v4.8-stable_win64_console.exe --headless --path godot --script res://tests/living_world.gd
.local/tools/godot/Godot_v4.8-stable_win64_console.exe --headless --path godot --script res://tests/building.gd
.local/tools/godot/Godot_v4.8-stable_win64_console.exe --headless --path godot --script res://tests/incidents.gd
```

Backend integration tests use an explicitly fake provider in a throwaway database. The Godot check accelerates time and verifies physical letter delivery, assembly, workplace arrival, court, argument duration, ghost visibility and return. Browser tests cover the English primary interface and the preserved original prototype. Real Gemini run evidence is saved separately in the quality-review folder; mocked test results are never presented as live generation.

This remains a stylised prototype with modular room transitions and hand-authored skeletal animation. Speech generation is not instantaneous, background dialogue can arrive after an animation begins, and the web export uses shader fog rather than volumetric rendering. No payment uses real money.
