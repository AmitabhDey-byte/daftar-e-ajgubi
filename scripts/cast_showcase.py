"""Matched cast quality review; source room collections stay intact."""
import bpy,sys,math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
stage=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'after'
scene=bpy.context.scene
for c in scene.collection.children:c.hide_render=True;c.hide_viewport=True
show=bpy.data.collections.new('REVIEW · '+stage+' cast');scene.collection.children.link(show)
ids=['cat','kakkeshwar','hijibijbij','udo','budho','nyara']
for i,id in enumerate(ids):
    if stage=='after':
        root=bpy.data.objects['cast-'+id]
        objects=[root,*root.children_recursive]
        for obj in objects:
            if obj.type!='EMPTY':show.objects.link(obj)
        root.hide_set(False);root.hide_render=False
        for child in root.children:child.hide_set(False);child.hide_render=False
        root.location=((i-2.5)*1.55,0,0)
    else:
        source=next(o for o in bpy.data.collections['ROOM · reception'].objects if o.name.split('.')[0]=='actor-'+id)
        copies={o:o.copy() for o in [source,*source.children_recursive]}
        for original,copy in copies.items():
            show.objects.link(copy);copy.parent=copies.get(original.parent);copy.hide_render=False;copy.hide_set(False)
        copies[source].location=((i-2.5)*1.55,0,0)
def mat(name,color,rough=.8):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough
    return m
floor=mat('review warm charcoal',(.08,.065,.04))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.015));ground=bpy.context.object
for c in list(ground.users_collection):c.objects.unlink(ground)
show.objects.link(ground);ground.data.materials.append(floor)
for name,at,color,power,size in [('key',(-4,-6,8),(1,.81,.55),1500,7),('fill',(5,-3,5),(.72,.84,1),1050,5),('rim',(0,3,6),(1,.69,.34),1800,5)]:
    light=bpy.data.lights.new('review '+name,'AREA');light.energy=power;light.color=color;light.shape='DISK';light.size=size
    obj=bpy.data.objects.new('review '+name,light);show.objects.link(obj);obj.location=at
    obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('cast review camera');camera=bpy.data.objects.new('cast review camera',data);show.objects.link(camera)
camera.location=(0,-15,5.7);camera.rotation_euler=(Vector((0,0,1.15))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO';camera.data.ortho_scale=11;scene.camera=camera
scene.render.engine='CYCLES';scene.cycles.samples=40;scene.cycles.use_denoising=True
scene.world.color=(.1,.1,.1);scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1280;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.render.filepath=str(ROOT/('art-source/quality-review/'+stage+'-cast.png'))
scene.render.image_settings.file_format='PNG'
if stage=='after':bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/cast-showcase.blend'))
bpy.ops.render.render(write_still=True)
