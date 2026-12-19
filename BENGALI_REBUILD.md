# Bengali bureau rebuild

Nyara is exclusively the user/player. Preserve the former React prototype under a legacy route, existing Blender rooms, cast, task records, and Gemini/PostgreSQL backend. Godot is the primary world renderer and controller. Per the user's correction, React supplies an English interface and English subtitles; only spoken dialogue is Bengali. Reports default to English.

## Narrative and state

1. Green-bearded বুড়ো approaches Nyara in reception and asks for work in generated Bengali dialogue.
2. Nyara writes an assignment. Persist it as a commission/letter before any worker execution begins.
3. বুড়ো receives and visibly carries the letter through the corridor to the Director's chamber.
4. ব্যাকরণ শিং, a horned, bearded goat with a B.A. medallion/certificate, receives it and telephones the team.
5. Budho, Udo, Hijibijbij and Kakkeshwar physically assemble. Only then does the persisted four-worker task start.
6. Workers return to the required locations: Budho/Bhootnath Lane; Udo/main hall; Hijibijbij/side lane; Kakkeshwar/accounts. Real task states control their activities.
7. Completed, QC-approved output initiates a court gathering. All characters assemble. Byakoron presents the actual deliverable. Nyara pays five fictional rupees once; no real payment or payment credentials.

The accounts wardrobe is the in-world access point for assignments and persistent Nyara–Director conversation history. Room navigation and conversation use proximity checks. A generated line may describe state, but cannot invent completion or advance authoritative workflow.

## Chaos

Seeded/random 180–240 second intervals. A gathering prelude brings NPCs together without teleportation. Comic fights last 10–20 seconds. Wind and fog introduce an animated ghost, who says “কাজে ফিরে যাও, নইলে মরবে!” Workers return to their actual assigned rooms. The player is never forced to fight. Hold result delivery until the interruption has ended. Keep timing, RNG and flow testable independently of rendering.

## Reference and tools

- Character text: https://www.isid.ac.in/~deepayan/bengalionline.net/Archive/Sukumar/Prose/hajabarala.bn.html
- Original goat illustration: https://www.bongodorshon.com/home/story_detail/sukumar-ray-hojoborolo-turns-100
- Original old man page: https://bn.wikisource.org/wiki/পাতা:হ_য_ব_র_ল_-_সুকুমার_রায়_(১৯৫২).pdf/১৫
- Godot MCP: https://github.com/Coding-Solo/godot-mcp
- Soundbox, now Mirli: https://github.com/mirli-ai/soundbox

Godot 4.8 stable is the official release discovered during this pass. Single-threaded Compatibility web export avoids a cross-origin isolation requirement. Uncompressed Godot-specific GLBs are derived from the compressed originals, without replacing them. Godot MCP is installed locally and must be tested through a real client, rather than claimed available based on the repository.

This computer reports integrated AMD Radeon graphics. Mirli consequently uses CPU unless a working Vulkan runtime is verified. Inspect its actual speech catalogue for Bengali support before choosing a model; do not substitute English speech or claim synthesis without a non-empty, playable audio file. Keep slow voice generation asynchronous with honest status and subtitle continuity.

## Visual direction

The skill's initial design-system result was an unsuitable generic Swiss/enterprise layout. Its narrower vintage style result supplies useful cream/sepia guidance, but the product layout is custom: full world viewport, English literary serif typography, ink/teak/brass palette, printed letter forms and restrained period ornament. No dashboard panels across the main play view. Reveal letters, chat and evidence through the relevant conversation or wardrobe. Respect reduced motion, keyboard control and clear focus.

The user's lighting correction supersedes the brighter initial treatment: cool dim ambient illumination, deep corner shadows, small warm pools at the desks, and readable paths. The ghost has a separate luminous shroud and drifting fog. The mood is mysterious and humorous.
