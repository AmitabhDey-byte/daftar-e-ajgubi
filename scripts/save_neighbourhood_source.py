"""Save the exported modules as an editable Blender library without linked-font dependencies."""
import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
for asset in ['calcutta-street','office-stairs','lane-bench','tea-cart','tea-cup','records-desk']:
    previous=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/assets/props'/f'{asset}.glb'))
    collection=bpy.data.collections.new('MODULE · '+asset);bpy.context.scene.collection.children.link(collection)
    for obj in set(bpy.data.objects)-previous:
        for old in list(obj.users_collection):old.objects.unlink(obj)
        collection.objects.link(obj)
    collection.hide_render=asset!='calcutta-street';collection.hide_viewport=asset!='calcutta-street'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/neighbourhood.blend'))
