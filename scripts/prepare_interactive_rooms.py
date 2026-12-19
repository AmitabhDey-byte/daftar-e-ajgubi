"""Derived room openings and reusable props. The original .blend and web GLBs stay intact."""
import ast,json,math,re
from collections import defaultdict
from pathlib import Path
import bpy
from mathutils import Vector,Matrix

ROOT=Path(__file__).resolve().parents[1]
DATA=json.loads((ROOT/'godot/data/world.json').read_text(encoding='utf-8'))
OUT=ROOT/'art-source/quality-review/interactive-room-exports';OUT.mkdir(exist_ok=True)
PROPS=ROOT/'public/assets/props';PROPS.mkdir(exist_ok=True)
ROOMS={c.name.split(' · ',1)[1]:c for c in bpy.context.scene.collection.children if c.name.startswith('ROOM · ')}
source=ast.parse((ROOT/'scripts/refine_bureau.py').read_text(encoding='utf-8'))
function=next(node for node in source.body if isinstance(node,ast.FunctionDef) and node.name=='bake_static')
exec(compile(ast.Module(body=[function],type_ignores=[]),'bake_static','exec'))

def bounds(obj):
    points=[obj.matrix_world@Vector(corner) for corner in obj.bound_box]
    return [min(point[i] for point in points) for i in range(3)],[max(point[i] for point in points) for i in range(3)]

def overlap(first,second):return all(first[0][i]<second[1][i] and first[1][i]>second[0][i] for i in range(3))

for material in bpy.data.materials:
    if material.node_tree:
        for link in list(material.node_tree.links):
            if link.to_socket.name=='Normal' and link.from_node.type=='BUMP':material.node_tree.links.remove(link)

for room,data in DATA.items():
    if data['asset'] not in ROOMS:continue
    collection=ROOMS[data['asset']]
    for other in bpy.context.scene.collection.children:other.hide_viewport=other.hide_render=other!=collection
    temp=bpy.data.collections.new('Derived accessible '+room);bpy.context.scene.collection.children.link(temp)
    excluded=set()
    for obj in collection.objects:
        if obj.name.startswith(('actor-','Studio /')):
            excluded.update([obj,*obj.children_recursive])
    copies=[];cutters=[]
    for portal in data['portals']:
        x,z=portal['at'];width=portal.get('width',1.5)+.08
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,1.55))
        cutter=bpy.context.object;cutter.name='Doorway cutting tool'
        cutter.dimensions=(width,1.35,3.04);cutter.rotation_euler.z=-portal['yaw']
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        cutters.append(cutter)
    for obj in collection.objects:
        if obj in excluded or obj.type not in {'MESH','CURVE','FONT'}:continue
        name=obj.name.lower()
        if 'door' in name or 'telephone' in name or re.sub(r'\.\d+$','',name)=='receiver':continue
        if not data.get('outside') and any(name.startswith(word) for word in ['back wall','left return wall','right return wall','upper cornice','brass cornice','dark skirting','moulded pilaster','pilaster capital','dado /','cornice /','sash window']):continue
        if room=='corridor' and any(word in name for word in ['stair','baluster','banister']):continue
        if room=='street' and any(word in name for word in ['passerby','left return wall','right return wall']):continue
        if room=='side_lane' and 'lane bench' in name:continue
        if room=='tea_stall' and any(word in name for word in ['stall serving counter','counter polished top','counter panel','canvas awning','awning iron post','awning scallop','earthen tea cup','tea cup rim','kettle','biscuit tins']):continue
        copy=obj.copy();copy.data=obj.data.copy();temp.objects.link(copy)
        copy.parent=None;copy.matrix_world=obj.matrix_world.copy();copy.hide_set(False);copy.hide_render=False
        if (room=='main_hall' and 'clerk chair' in name) or (room=='accounting' and 'accountant chair' in name):
            centre=Vector((round(copy.matrix_world.translation.x/2.7)*2.7,-.85,0)) if room=='main_hall' else Vector((.35,-1.35,0))
            copy.matrix_world=Matrix.Translation(centre)@Matrix.Rotation(math.pi,4,'Z')@Matrix.Translation(-centre)@copy.matrix_world
        if copy.type=='MESH':
            bpy.context.view_layer.objects.active=copy
            for cutter in cutters:
                if overlap(bounds(copy),bounds(cutter)):
                    modifier=copy.modifiers.new('Walkable opening','BOOLEAN');modifier.operation='DIFFERENCE';modifier.solver='EXACT';modifier.object=cutter
                    bpy.ops.object.modifier_apply(modifier=modifier.name)
        copies.append(copy)
    for cutter in cutters:bpy.data.objects.remove(cutter,do_unlink=True)
    bpy.context.view_layer.update()
    batches=bpy.data.collections.new('Accessible batches '+room);bpy.context.scene.collection.children.link(batches)
    bake_static(room,copies,batches)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in batches.objects:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(data['asset']+'.glb')),use_selection=True,export_format='GLB',export_apply=True,export_animations=False,export_lights=False,export_cameras=False,export_image_format='JPEG')
    for group in (temp,batches):
        for obj in list(group.objects):bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.collections.remove(group)
    print('ACCESSIBLE_ROOM',room,flush=True)

bpy.ops.object.select_all(action='DESELECT')
props=bpy.data.collections.new('MODULAR · functional door and telephone');bpy.context.scene.collection.children.link(props)
def material(fragment,fallback,metal=0):
    found=next((m for m in bpy.data.materials if fragment in m.name.lower()),None)
    if found:return found
    m=bpy.data.materials.new(fragment);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*fallback,1);p.inputs['Roughness'].default_value=.76;p.inputs['Metallic'].default_value=metal
    return m
wood=material('hand rubbed',(.12,.065,.026));edge=material('old teak edge',(.20,.12,.055));brass=material('tarnished brass',(.36,.24,.08),.65);black=material('blackened timber',(.018,.014,.01));paper=material('aged paper',(.65,.54,.35))
def empty(name,parent=None,at=(0,0,0)):
    obj=bpy.data.objects.new(name,None);props.objects.link(obj);obj.parent=parent;obj.location=at;return obj
def box(name,at,size,mat,parent,bevel=.014):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj=bpy.context.object;obj.name=name;obj.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=obj.modifiers.new('Worn edge','BEVEL');mod.width=bevel;mod.segments=3;bpy.ops.object.modifier_apply(modifier=mod.name)
    for c in list(obj.users_collection):c.objects.unlink(obj)
    props.objects.link(obj);obj.parent=parent;obj.location=at;obj.data.materials.append(mat);return obj
def ball(name,at,scale,mat,parent):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=10)
    obj=bpy.context.object;obj.name=name;obj.scale=scale
    for c in list(obj.users_collection):c.objects.unlink(obj)
    props.objects.link(obj);obj.parent=parent;obj.location=at;obj.data.materials.append(mat)
    for poly in obj.data.polygons:poly.use_smooth=True
    return obj
def rod(name,a,b,r,mat,parent):
    first,second=Vector(a),Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=(second-first).length)
    obj=bpy.context.object;obj.name=name
    for c in list(obj.users_collection):c.objects.unlink(obj)
    props.objects.link(obj);obj.parent=parent;obj.location=(first+second)/2;obj.rotation_euler=(second-first).to_track_quat('Z','Y').to_euler();obj.data.materials.append(mat)
    for poly in obj.data.polygons:poly.use_smooth=True
    return obj
def export(root,name):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in [root,*root.children_recursive]:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(PROPS/(name+'.glb')),use_selection=True,export_format='GLB',export_animations=False,export_image_format='JPEG')

door=empty('BureauDoor')
for x in [-.84,.84]:
    box('Teak jamb',(x,0,1.48),(.15,.24,2.96),wood,door)
    box('Raised jamb bead',(x,-.15,1.48),(.08,.05,2.96),edge,door)
box('Moulded lintel',(0,0,2.97),(1.98,.30,.19),edge,door)
box('Cornice cap',(0,0,3.10),(2.06,.34,.08),wood,door)
box('Brass threshold',(0,0,.025),(1.68,.42,.035),brass,door,.003)
hinge=empty('DoorHinge',door,(-.75,0,0))
box('Six panel leaf',(.75,-.025,1.44),(1.48,.105,2.85),wood,hinge)
for x in [.38,1.12]:
    for z in [.52,1.45,2.38]:
        box('Recessed border',(x,-.09,z),(.59,.05,.75),edge,hinge)
        box('Inset panel',(x,-.12,z),(.49,.025,.64),wood,hinge)
for z in [.3,1.45,2.62]:rod('Brass hinge',(.025,-.065,z-.10),(.025,-.065,z+.10),.027,brass,hinge)
for y in [-.15,.12]:
    ball('Knob', (1.29,y,1.35),(.055,.05,.055),brass,hinge)
    box('Escutcheon',(1.29,y*.76,1.24),(.10,.025,.23),brass,hinge,.012)
export(door,'office-door')

phone=empty('BureauTelephone')
box('Bakelite base',(0,0,.07),(.55,.42,.14),black,phone,.045)
box('Brass plinth',(0,0,.025),(.57,.44,.025),brass,phone,.012)
for x in [-.19,.19]:rod('Cradle post',(x,.06,.12),(x,.06,.37),.022,brass,phone)
dial=empty('PhoneDial',phone,(0,-.075,.155))
rod('Rotary brass dial',(0,0,0),(0,0,.025),.15,brass,dial)
for i in range(10):
    angle=i*math.tau/10
    rod('Dial finger hole',(.105*math.cos(angle),.105*math.sin(angle),.025),(.105*math.cos(angle),.105*math.sin(angle),.033),.022,black,dial)
rod('Dial centre',(0,0,.025),(0,0,.038),.066,paper,dial)
receiver=empty('PhoneReceiver',phone,(0,.06,.39))
box('Receiver handle',(0,0,.025),(.44,.075,.08),black,receiver,.035)
for x in [-.22,.22]:
    ball('Receiver earpiece',(x,0,-.035),(.085,.09,.075),black,receiver)
    rod('Receiver brass rim',(x,0,-.10),(x,0,-.087),.067,brass,receiver)
for i in range(20):
    angle=i*.9;next_angle=(i+1)*.9
    rod('Coiled telephone cord',(.29+math.cos(angle)*.025,.10+math.sin(angle)*.025,.36-i*.012),(.29+math.cos(next_angle)*.025,.10+math.sin(next_angle)*.025,.36-(i+1)*.012),.008,black,phone)
export(phone,'office-telephone')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/interactive-props.blend'))
print('Derived accessible rooms and functional props exported; original source preserved.',flush=True)
