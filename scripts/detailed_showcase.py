"""Inspection render from exported models. Never modifies the main Blender file."""
import bpy,math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
ids='nyara old_man byakoron udo budho hijibijbij kakkeshwar cat owl ghost tea_seller peon visitor archivist clerk archive_assistant mecho_bhoot brahmadaitya nalin charu'.split()
for i,id in enumerate(ids):
    x=(i%5-2)*2.42
    z=(3-i//5)*3.55
    old=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'godot/assets/cast'/f'{id}.glb'))
    objects=set(bpy.data.objects)-old
    for obj in objects:
        if obj.parent not in objects:obj.location+=Vector((x,0,z))
        if obj.animation_data:obj.animation_data.action=None
    for obj in objects:
        if obj.type=='ARMATURE':
            obj.hide_set(False)
            for bone in obj.pose.bones:bone.matrix_basis.identity()
    bpy.ops.object.text_add(location=(x,-.1,z-.14),rotation=(math.pi/2,0,0))
    label=bpy.context.object;label.data.body=id.replace('_',' ').upper()
    label.data.size=.142;label.data.align_x='CENTER'
for at,power,color,size in [((-6,-7,12),2300,(1,.78,.54),9),((5,-6,5),1400,(.57,.78,.88),9),((1,3,10),1800,(.52,.72,.68),7)]:
    data=bpy.data.lights.new('review lamp','AREA');data.energy=power;data.color=color;data.shape='DISK';data.size=size
    obj=bpy.data.objects.new('review lamp',data);scene.collection.objects.link(obj);obj.location=at
    obj.rotation_euler=(Vector((0,0,6))-obj.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('New cast camera');camera=bpy.data.objects.new('New cast camera',data);scene.collection.objects.link(camera)
camera.location=(0,-18,6.49);camera.rotation_euler=(Vector((0,0,6.49))-camera.location).to_track_quat('-Z','Y').to_euler()
data.type='ORTHO';data.ortho_scale=14.35;scene.camera=camera
scene.world=bpy.data.worlds.new('Evening');scene.world.color=(.04,.055,.05)
scene.render.engine='CYCLES';scene.cycles.samples=6;scene.cycles.use_denoising=True
scene.view_settings.view_transform='AgX';scene.render.resolution_x=1900;scene.render.resolution_y=1900;scene.render.resolution_percentage=100
scene.render.filepath=str(ROOT/'art-source/quality-review/ensemble-detail.png')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/detailed-ensemble.blend'))
bpy.ops.render.render(write_still=True)
