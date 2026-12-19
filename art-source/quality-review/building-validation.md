# Connected office review — 18 December 2026

Implemented: enclosing office walls / ceilings with camera cutaways; a continuous road-to-lane floor; opposite shopfronts and an enlarged bureau frontage; two stair flights with a half landing and upper doorway; an upper landing, washroom and terrace; twenty-plus potted plants; a terrace bench; levitating-register and fish-juggling folklore actions. The earlier tea seller, usable seating, roaming staff and archive characters remain in place.

The building still loads modular room sets at doorways. Original room GLBs and the original main Blender source are preserved. New editable sources: `office-building.blend`, `neighbourhood.blend`, `neighbourhood-cast.blend` in `art-source`.

Passed:

- 12 JavaScript checks, including all 18 skinned cast assets and neutral facial defaults: `.local/building-js-test.log`.
- Native building, living-world and full commission / chaos checks after animation culling: `.local/final-building.log`, `.local/final-living_world.log`, `.local/final-workflow.log`.
- Connected-door / telephone test: `.local/building-connections-test.log`.
- Backend integration, including maximum-length letter, four worker stages, English / Bengali dialogue contract and exactly-once payment: `.local/building-backend-test.log`. This integration uses mocked Gemini in a disposable database.
- Three browser regressions (movement / mobile interface, telephone / Director route, plain-text HTTP 500 retry): `.local/building-browser-regression.log`.
- Final browser road-out / road-back, reception, both stair flights, upper rooms, terrace return and Accounts route: `.local/building-browser-final.log`.
- Live Gemini Mechho Bhoot conversation: `living-dialogue-live.json`, with English captions and Bengali speech text. No user assignment was submitted by this check.
- Godot web export without export errors, and the TypeScript / Vite production build: `.local/building-export.log`, `.local/building-vite.log`. The existing legacy chunk-size warning remains.

The last camera adjustment was visually checked at 1280 × 800, with Nyara fully in frame beside the reception doorway. The exported build was then walked through reception → corridor → upper landing → terrace, and Nyara physically sat on the terrace bench. No browser page errors occurred.

Final captures:

- `building-reception-final.png`: enclosed reception, plants, telephone and waiting chair.
- `building-terrace-final.png`: Nyara sitting on the roof bench, plants, water tank, laundry and parapets.
- `building-opposite-shops-wide.png`: opposing pavement / shops, tram road, pedestrians and bureau forecourt.
- `building-washroom.png`: upper-floor washroom.
- `living-cast.png`: eight additional cast models.

The earlier `*-review.png` captures are retained as intermediate comparisons. The final production bundle includes the current Godot package.
