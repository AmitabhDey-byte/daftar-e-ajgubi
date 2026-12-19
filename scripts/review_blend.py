"""Render a temporary inspection view and report the current Blender asset structure.

Run with:
  blender --background art-source/bureau-world.blend --python scripts/review_blend.py

The camera, lights and render settings are temporary and are not saved into the project.
"""
import bpy
import json
import os
import sys
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REVIEW = os.path.join(ROOT, "art-source", "quality-review")
os.makedirs(REVIEW, exist_ok=True)

scene = bpy.context.scene
arguments = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
room = arguments[0] if arguments else "exterior"
stage = arguments[1] if len(arguments) > 1 else "before"
for collection in scene.collection.children:
    if collection.name.startswith("ROOM · "):
        collection.hide_render = collection.name != "ROOM · " + room
def collection_summary(collection):
    meshes = [o for o in collection.objects if o.type == "MESH"]
    mats = sorted({m.name for o in meshes for m in o.data.materials if m})
    no_uv = sum(1 for o in meshes if len(o.data.uv_layers) == 0)
    return {
        "name": collection.name,
        "objects": len(collection.objects),
        "meshes": len(meshes),
        "objects_without_uv": no_uv,
        "materials": mats,
        "hidden_viewport": collection.hide_viewport,
        "hidden_render": collection.hide_render,
    }

report = {
    "scene": scene.name,
    "collections": [collection_summary(c) for c in scene.collection.children if c.name.startswith("ROOM · ")],
    "materials": [
        {"name": m.name, "base_color": list(m.diffuse_color), "roughness": float(m.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value) if m.use_nodes and m.node_tree.nodes.get("Principled BSDF") else None, "metallic": float(m.node_tree.nodes.get("Principled BSDF").inputs["Metallic"].default_value) if m.use_nodes and m.node_tree.nodes.get("Principled BSDF") else None, "has_image_texture": bool(m.use_nodes and any(n.type == "TEX_IMAGE" for n in m.node_tree.nodes))}
        for m in bpy.data.materials
    ],
    "camera_count_before_review": sum(1 for o in bpy.data.objects if o.type == "CAMERA"),
    "light_count_before_review": sum(1 for o in bpy.data.objects if o.type == "LIGHT"),
}
if room == "exterior":
    with open(os.path.join(REVIEW, stage + "-report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

# Temporary presentation rig for a consistent before/after review render.
camera_data = bpy.data.cameras.new("review camera · temporary")
camera = bpy.data.objects.new("review camera · temporary", camera_data)
scene.collection.objects.link(camera)
camera.location = (0, -17.2, 8.0)
target = Vector((0, 0.1, 2.65))
camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.lens = 43
camera.data.dof.use_dof = False
scene.camera = camera

def area_light(name, location, color, power, size, target_point=(0, 1.2, 2.1)):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = power
    data.color = color
    data.shape = "DISK"
    data.size = size
    data.use_shadow = True
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = (Vector(target_point) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj

area_light("review key · temporary", (-5.8, -7.0, 11.0), (1.0, .80, .59), 1800, 7.0)
area_light("review fill · temporary", (6.0, -4.0, 6.2), (1.0, .69, .43), 950, 8.0)
area_light("review sky bounce · temporary", (0.0, 2.0, 10.0), (.58, .70, 1.0), 700, 8.0)

world = scene.world or bpy.data.worlds.new("review world · temporary")
scene.world = world
world.use_nodes = True
background = world.node_tree.nodes.get("Background")
if background:
    background.inputs["Color"].default_value = (.16, .105, .055, 1)
    background.inputs["Strength"].default_value = .45

scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1440
scene.render.resolution_y = 810
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.film_transparent = False
scene.render.filepath = os.path.join(REVIEW, f"{stage}-{room}.png")
scene.render.use_file_extension = True
scene.view_settings.view_transform = "AgX"
looks = scene.view_settings.bl_rna.properties["look"].enum_items.keys()
for look in ("AgX - Medium High Contrast", "AgX - Medium High Contrast Low" ):
    if look in looks:
        scene.view_settings.look = look
        break
scene.view_settings.exposure = 0
scene.view_settings.gamma = 1

if hasattr(scene, "eevee") and hasattr(scene.eevee, "taa_render_samples"):
    scene.eevee.taa_render_samples = 48

bpy.ops.render.render(write_still=True)
print("REVIEW_RENDER", scene.render.filepath)
