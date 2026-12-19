"""Inspection render from exported models. Never modifies the main Blender file."""
import bpy,math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
for id,x in [('byakoron',-2.2),('old_man',0),('ghost',2.3)]:
    old=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'godot/assets/cast'/f'{id}.glb'))
    objects=set(bpy.data.objects)-old
    for obj in objects:
        if obj.parent not in objects:obj.location.x+=x
        if obj.animation_data:obj.animation_data.action=None
    for obj in objects:
        if obj.type=='ARMATURE':
            obj.hide_set(False)
            for bone in obj.pose.bones:bone.matrix_basis.identity()
    bpy.ops.object.text_add(location=(x,-.1,-.08),rotation=(math.pi/2,0,0))
    label=bpy.context.object;label.data.body={'byakoron':'BYAKORON SINGH, B.A.','old_man':'THE LITTLE OLD MAN','ghost':'THE OFFICE GHOST'}[id]
    label.data.size=.14;label.data.align_x='CENTER'
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.13))
mat=bpy.data.materials.new('Teak charcoal');mat.diffuse_color=(.025,.038,.029,1);bpy.context.object.data.materials.append(mat)
for at,power,color,size in [((-4,-5,7),1000,(1,.72,.43),5),((4,-2,4),550,(.42,.69,.64),4),((1,3,5),1200,(.52,.72,.68),4)]:
    data=bpy.data.lights.new('review lamp','AREA');data.energy=power;data.color=color;data.shape='DISK';data.size=size
    obj=bpy.data.objects.new('review lamp',data);scene.collection.objects.link(obj);obj.location=at
    obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('New cast camera');camera=bpy.data.objects.new('New cast camera',data);scene.collection.objects.link(camera)
camera.location=(0,-11,3.5);camera.rotation_euler=(Vector((0,0,1.3))-camera.location).to_track_quat('-Z','Y').to_euler()
data.type='ORTHO';data.ortho_scale=7.6;scene.camera=camera
scene.world=bpy.data.worlds.new('Evening');scene.world.color=(.04,.055,.05)
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.view_settings.view_transform='AgX';scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.render.filepath=str(ROOT/'art-source/quality-review/new-cast.png')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/new-cast-showcase.blend'))
bpy.ops.render.render(write_still=True)
