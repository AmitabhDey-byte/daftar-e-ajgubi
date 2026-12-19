"""Open the generated file with the exterior collection visible and save the edit-ready scene."""
import bpy
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLEND = os.path.join(ROOT, "art-source", "bureau-world.blend")
bpy.ops.wm.open_mainfile(filepath=BLEND)
for collection in bpy.context.scene.collection.children:
    if collection.name.startswith("ROOM · "):
        hidden = collection.name != "ROOM · exterior"
        collection.hide_viewport = hidden
        collection.hide_render = hidden
bpy.ops.wm.save_as_mainfile(filepath=BLEND)
print("Organized Blender project:", BLEND)
