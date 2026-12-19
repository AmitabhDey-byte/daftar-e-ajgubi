"""Non-destructive facial shape keys and reusable IK controls for the new cast."""
import bpy, math, json, sys
import numpy as np
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/assets/cast'
report=json.loads((OUT/'manifest.json').read_text())
collection=bpy.data.collections['CAST · articulated ensemble']
ochre=bpy.data.materials.get('Cast / ochre waistcoat') or bpy.data.materials.new('Cast / ochre waistcoat')
ochre.use_nodes=True
ochre.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.24,.14,.06,1)
ochre.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.91
for material in bpy.data.materials:
    if not material.name.startswith('Cast / '):continue
    if not any(word in material.name for word in ('muslin','waistcoat','frock coat','ginger fur','crow feather')):continue
    tree=material.node_tree
    if any(n.type=='TEX_IMAGE' for n in tree.nodes):continue
    base=tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value[:3]
    size=192
    rng=np.random.default_rng(1897)
    yy,xx=np.indices((size,size),dtype=np.float32)
    grain=.92+rng.random((size,size),dtype=np.float32)*.13+.025*np.sin(xx*math.pi/2)*np.sin(yy*math.pi/2)
    linear=np.clip(grain[:,:,None]*np.array(base)[None,None,:],0,1)
    pixels=np.ones((size,size,4),dtype=np.float32)
    pixels[:,:,:3]=np.where(linear<.0031308,linear*12.92,1.055*linear**(1/2.4)-.055)
    texture=bpy.data.images.new(material.name+' woven grain',width=size,height=size,alpha=False)
    texture.pixels.foreach_set(pixels.ravel());texture.pack()
    node=tree.nodes.new('ShaderNodeTexImage');node.image=texture
    tree.links.new(node.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for id,entry in report.items():
    if only and id not in only:continue
    rig=bpy.data.objects['cast-'+id]
    rig.hide_set(False);rig.hide_render=False
    rig.location=(0,0,0)
    mesh=next(o for o in rig.children if o.type=='MESH')
    h=1.75 if id=='cat' else 2.35 if id in ('kakkeshwar','hijibijbij','udo') else 1.88 if id=='owl' else 2.17
    if not mesh.data.shape_keys:
        mesh.shape_key_add(name='Basis',from_mix=False)
        for name in ('Blink','MouthOpen','BrowAngry','Smile'):
            key=mesh.shape_key_add(name=name,from_mix=False)
            for v in key.data:
                x,y,z=v.co/h
                if name=='Blink' and y<-.120 and .842<z<.908 and abs(abs(x)-.056)<.034:
                    v.co.z=(.875+(z-.875)*.075)*h
                if name=='MouthOpen' and y<-.118 and .767<z<.804 and abs(x)<.048:
                    v.co.z=(.787+(z-.787)*2.9-.006)*h
                if name=='BrowAngry' and y<-.111 and .904<z<.930 and .015<abs(x)<.098:
                    v.co.z+=(abs(x)-.057)*.48*h
                if name=='Smile' and y<-.121 and .768<z<.806 and abs(x)<.05:
                    v.co.z+=(abs(x)*.20)*h
    for key in mesh.data.shape_keys.key_blocks:key.value=0
    if id=='budho':
        for slot in mesh.material_slots:
            if slot.material.name=='Cast / burgundy waistcoat':slot.material=ochre
    if id=='nyara':
        indigo=bpy.data.materials['Cast / indigo frock coat']
        if indigo.name not in [m.name for m in mesh.data.materials]:mesh.data.materials.append(indigo)
        index=list(mesh.data.materials).index(indigo)
        for polygon in mesh.data.polygons:
            if mesh.data.materials[polygon.material_index].name=='Cast / unbleached muslin' and sum(mesh.data.vertices[v].co.z for v in polygon.vertices)/len(polygon.vertices)<h*.43:
                polygon.material_index=index
        if not bpy.data.objects.get('Nyara / clerk cap'):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=12,radius=1,location=(0,.018,h*.982))
            cap=bpy.context.object;cap.name='Nyara / clerk cap';cap.scale=(.245,.225,.058)
            bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
            cap.data.materials.append(bpy.data.materials['Cast / burgundy waistcoat'])
            for polygon in cap.data.polygons:polygon.use_smooth=True
            for c in list(cap.users_collection):c.objects.unlink(cap)
            collection.objects.link(cap)
            group=cap.vertex_groups.new(name='head');group.add(list(range(len(cap.data.vertices))),1,'REPLACE')
            modifier=cap.modifiers.new('Armature','ARMATURE');modifier.object=rig;cap.parent=rig
    if id=='owl' and not bpy.data.objects.get('Owl / facial disk L'):
        for side,sign in [('L',-1),('R',1)]:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=1,location=(sign*.073*h,-.104*h,.86*h))
            disk=bpy.context.object;disk.name='Owl / facial disk '+side;disk.scale=(.09*h,.031*h,.112*h)
            bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
            disk.data.materials.append(bpy.data.materials['Cast / cat cream'])
            for polygon in disk.data.polygons:polygon.use_smooth=True
            for c in list(disk.users_collection):c.objects.unlink(disk)
            collection.objects.link(disk)
            group=disk.vertex_groups.new(name='head');group.add(list(range(len(disk.data.vertices))),1,'REPLACE')
            modifier=disk.modifiers.new('Armature','ARMATURE');modifier.object=rig;disk.parent=rig
        for key in mesh.data.shape_keys.key_blocks:
            for vertex in key.data:
                if vertex.co.y<-.17*h and .76*h<vertex.co.z<.86*h:vertex.co.y=-.17*h+(vertex.co.y+.17*h)*.45
    # Artist-facing hand IK, off by default so baked animation stays unchanged.
    for side in ('L','R'):
        control=bpy.data.objects.get(id+' hand IK '+side)
        if not control:
            control=bpy.data.objects.new(id+' hand IK '+side,None)
            collection.objects.link(control);control.empty_display_size=.12;control.empty_display_type='SPHERE'
            control.location=rig.matrix_world@rig.data.bones['hand.'+side].head_local
            control.hide_render=True;control.hide_set(True)
            ik=rig.pose.bones['forearm.'+side].constraints.new('IK')
            ik.name='Hand reach · enable for posing';ik.target=control;ik.chain_count=2;ik.influence=0
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    for child in rig.children:
        if child.type=='MESH':child.select_set(True)
    bpy.context.view_layer.objects.active=rig
    links=[]
    for material in mesh.data.materials:
        for link in list(material.node_tree.links):
            if link.to_socket.name=='Normal':
                links.append((material.node_tree,link.from_socket,link.to_socket));material.node_tree.links.remove(link)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(id+'.glb')),use_selection=True,export_apply=False,export_format='GLB',
        export_animation_mode='NLA_TRACKS',export_animations=True,export_force_sampling=True,export_frame_range=False,
        export_skins=True,export_morph=True,export_meshopt_compression_enable=True)
    for tree,a,b in links:tree.links.new(a,b)
    for key in mesh.data.shape_keys.key_blocks:key.value=0
    entry['morph_targets']=['Blink','MouthOpen','BrowAngry','Smile']
    entry['vertices']=sum(len(child.data.vertices) for child in rig.children if child.type=='MESH')
    entry['ik_controls']='Two optional arm IK targets in the editable Blender project. Runtime uses baked clips.'
    rig.hide_render=True;rig.hide_set(True)
    print('FACIAL',id,flush=True)
(OUT/'manifest.json').write_text(json.dumps(report,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/bureau-world.blend'))
