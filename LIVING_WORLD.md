# Office building and neighbourhood

The original nine rooms and main Blender source remain intact. Derived room exports remove the obsolete return walls and stair pieces so the new enclosing shell and reusable props can fit correctly.

The playable office has reception, the central corridor, Main Hall, Accounts, Records Archive, the Director's chamber, an upper landing, a washroom and a terrace. The corridor's staircase has two 11-tread flights, 15 cm risers, brass nosings, handrails, a half landing and a raised doorway. Upstairs rooms use modular doorway transitions, matching the existing game. It is a connected building with separately loaded room sets, not a single seamless simulation of every exterior metre.

Indoor sets hide the street completely. Four-wall shells have weathered cream plaster, green dado panels, teak trim, closed sash windows and ceilings. Only walls between the camera and the room cut down for visibility. The wider office facade retains the original entrance, with new side wings and roof parapets. Both sides of the tram road have colonial shopfronts, shutters, balconies, awnings and signs. The terrace places the street below its parapet. Background crowds are visual pedestrians; the named corridor staff and ghosts are the interactive actors.

Eight additional rigged models bring the cast to eighteen: Haripada, Gopal, Bimala, Niren, Haricharan, Molina, Brahmadaitya and Mechho Bhoot. The models reuse the existing 30-bone / 43-clip rig and four facial targets, with neutral defaults. Each has a distinct silhouette and accessories. Ghost actions use real book and fish meshes, rather than chat-only descriptions. Friendly ghosts do not replace the timed argument-ending ghost.

Seats use reservation and approach / sit / stand states. Udo and Kakkeshwar have purposeful desk-and-room routines, and Gopal uses the reception chair. Doorway arrival now requires actually crossing the door plane, preventing NPCs from stopping just short and getting stranded. A continuous ground collider fixes the former road-to-lane floor lip. Haripada hands Nyara a visible tea cup or leaves it on the counter if Nyara walks away.

All new geometry is original procedural Blender work using the existing material palette. It is batched by material; walls retain individual cutaway groups. No downloaded model or image is used. Texture and character resources are shared across the modular rooms. English UI / subtitles and Bengali speech are preserved.

Offscreen actors retain their room navigation and task state, while skeletal / facial animation processing is disabled until they are visible. The hidden street population also pauses its render-side animation indoors. This avoids evaluating twenty-eight animated figures when only a few are in the room.

## Sources and rebuild

Folklore inspiration: [The Story of a Brahmadaitya, Folk-tales of Bengal](https://en.wikisource.org/wiki/Folk-tales_of_Bengal/The_Story_of_a_Brahmadaitya), and the fish-loving spirit described in [Ghosts in Bengali culture](https://en.wikipedia.org/wiki/Ghosts_in_Bengali_culture). The figures are a playful interpretation, not a claim of one definitive folkloric appearance. Street proportions and shopfront rhythm were informed by [Chowringhee Street, Calcutta, Sarmaya](https://sarmaya.in/objects/photography/chowringhee-street-calcutta/).

- `scripts/build_living_cast.py`: eight new skinned characters; `scripts/normalise_cast_faces.py` resets neutral facial defaults.
- `scripts/build_neighbourhood.py`: street, opposite shops, furniture and tea cart. `--street-only` preserves the building staircase module.
- `scripts/build_office_building.py`: enclosing room shells, upper rooms, stairs, roof garden, facade wings and ghost props.
- `scripts/prepare_interactive_rooms.py`: non-destructive derived openings and removal of superseded pieces.
- `scripts/build-building.ps1`: ordered building art / Godot rebuild. Run `npm run build` afterwards for the production React bundle.

The editable sources are `art-source/neighbourhood-cast.blend`, `art-source/neighbourhood.blend` and `art-source/office-building.blend`. The original `art-source/bureau-world.blend` is preserved. Browser captures and the cast showcase are in `art-source/quality-review`.

## Validation

`godot/tests/building.gd` verifies a physical road-out / road-back walk, the front entrance, all indoor backdrop exclusions, both stair flights, the washroom tap, terrace and return doors, descent, the lower Accounts doorway, and both folklore prop routines. The existing living-world, connected-door and full commission / chaos checks also pass. The twelve JavaScript checks validate all eighteen rigs, neutral morphs, the preserved simulation and HTTP error handling. Backend integration uses mocked Gemini and a disposable database.

`art-source/quality-review/living-dialogue-live.json` records a separate successful **live Gemini** Mechho Bhoot conversation with English subtitle text and Bengali `spoken_text`. That check does not submit an assignment or modify the user's saved letter. Browser regression covers the primary UI, telephone, complete upper-floor trip and the plain-text HTTP 500 retry.
