"""Correct the ear pivot on the existing joined Byakoron mesh, preserving its rig."""
import bpy,math
from mathutils import Matrix
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
rig=bpy.data.objects['cast-byakoron']
mesh=next(obj for obj in rig.children if obj.type=='MESH')
indices=[v.index for v in mesh.data.vertices if abs(v.co.x)>.55 and 1.55<v.co.z<2.2]
assert 300<len(indices)<1500,len(indices)
for key in mesh.data.shape_keys.key_blocks:
    for index in indices:
        point=key.data[index].co
        point[:]=Matrix.Rotation(-math.copysign(.24,point.x),4,'Y')@point
bpy.ops.object.select_all(action='DESELECT');rig.hide_set(False);rig.hide_render=False;rig.select_set(True);mesh.hide_set(False);mesh.hide_render=False;mesh.select_set(True)
bpy.context.view_layer.objects.active=rig
links=[]
for material in mesh.data.materials:
    for link in list(material.node_tree.links):
        if link.to_socket.name=='Normal':links.append((material.node_tree,link.from_socket,link.to_socket));material.node_tree.links.remove(link)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/assets/cast/byakoron.glb'),use_selection=True,export_format='GLB',export_apply=False,export_animation_mode='NLA_TRACKS',export_animations=True,export_force_sampling=True,export_frame_range=False,export_skins=True,export_meshopt_compression_enable=True)
for tree,a,b in links:tree.links.new(a,b)
rig.hide_render=True;rig.hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/bureau-world.blend'))
print('Fixed existing goat ear vertices:',len(indices))
