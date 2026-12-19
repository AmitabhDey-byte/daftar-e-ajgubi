"""Add reusable street scenery, safe stairs, a tea cart and furniture from the existing art palette."""
import bpy,ast,math,random
from pathlib import Path
from collections import defaultdict
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(str(ROOT/'art-source/bureau-world.blend'),link=False) as (available,loaded):
    loaded.materials=[name for name in available.materials if any(part in name.lower() for part in ['hand rubbed','old teak edge','tarnished brass','forged iron','sun worn','old ivory','chipped green','aged paper'])]
PROPS=ROOT/'public/assets/props';PROPS.mkdir(exist_ok=True)
for collection in bpy.context.scene.collection.children:collection.hide_render=True;collection.hide_viewport=True
helpers=ast.parse((ROOT/'scripts/prepare_interactive_rooms.py').read_text(encoding='utf-8'))
for node in helpers.body:
    if isinstance(node,ast.FunctionDef) and node.name in {'material','empty','box','ball','rod'}:exec(compile(ast.Module(body=[node],type_ignores=[]),'prop helpers','exec'))
source=ast.parse((ROOT/'scripts/refine_bureau.py').read_text(encoding='utf-8'))
node=next(n for n in source.body if isinstance(n,ast.FunctionDef) and n.name=='bake_static')
exec(compile(ast.Module(body=[node],type_ignores=[]),'batch helper','exec'))
wood=material('hand rubbed',(.13,.065,.027));edge=material('old teak edge',(.24,.13,.06));brass=material('tarnished brass',(.43,.31,.13),.6)
iron=material('forged iron',(.025,.035,.033));cream=material('sun worn',(.56,.48,.34));plaster=material('old ivory',(.53,.49,.37));green=material('chipped green',(.10,.23,.16));burgundy=material('burgundy',(.24,.055,.035));paper=material('aged paper',(.64,.54,.34));stone=material('neighbourhood paving',(.14,.16,.14));ochre=material('neighbourhood ochre',(.35,.22,.10));clay=material('terracotta tea clay',(.36,.17,.075));leaf=material('banyan foliage',(.055,.14,.095))
RNG=random.Random(1924)
font=bpy.data.fonts.load('C:/Windows/Fonts/georgia.ttf',check_existing=True)
def begin(name):
    global props,root
    props=bpy.data.collections.new('NEIGHBOURHOOD · '+name);bpy.context.scene.collection.children.link(props)
    root=empty(name)
def text(value,at,size=.2,parent=None,mat=paper):
    curve=bpy.data.curves.new('Sign '+value,'FONT');curve.body=value;curve.font=font;curve.size=size;curve.align_x='CENTER';curve.extrude=.002
    obj=bpy.data.objects.new('Hand-painted '+value,curve);props.objects.link(obj);obj.parent=parent or root;obj.location=at;obj.rotation_euler=(math.pi/2,0,0);obj.data.materials.append(mat)
def ring(name,at,r,mat,parent=None,rotation=(0,0,0),thick=.022):
    bpy.ops.mesh.primitive_torus_add(major_segments=24,minor_segments=8,major_radius=r,minor_radius=thick)
    obj=bpy.context.object;obj.name=name
    for c in list(obj.users_collection):c.objects.unlink(obj)
    props.objects.link(obj);obj.parent=parent or root;obj.location=at;obj.rotation_euler=rotation;obj.data.materials.append(mat)
def publish(name):
    bpy.context.view_layer.update()
    batched=bpy.data.collections.new('Batched '+name);bpy.context.scene.collection.children.link(batched)
    bake_static(name,list(props.objects),batched)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in batched.objects:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(PROPS/(name+'.glb')),use_selection=True,export_format='GLB',export_animations=False,export_image_format='JPEG')
    batched.hide_render=True;batched.hide_viewport=True;props.hide_render=True;props.hide_viewport=True
    print('NEIGHBOURHOOD_ASSET',name,flush=True)

exec(compile((ROOT/'scripts/modular_art_helpers.py').read_text(encoding='utf-8'),'fast modular helpers','exec'))
begin('calcutta-street')
box('Continuous city ground',(0,0,-.19),(110,110,.18),stone,root,.005)
box('Bhootnath carriage road',(0,-8,-.09),(42,7,.06),stone,root,.005)
for y in [-4.6,-11.5]:
    box('Pavement curb',(0,y,-.01),(43,.27,.20),cream,root,.018)
    for x in range(-21,22,2):box('Pavement joint',(x,y-.55,.015),(.022,1.0,.012),iron,root,.001)
for y in [-7.2,-8.7]:box('Tram rail',(0,y,-.042),(85,.05,.026),iron,root,.002)
def facade(x,y,width,height,rotation=0,index=0):
    group=empty('Calcutta shopfront',root,(x,y,0));group.rotation_euler.z=rotation
    box('Weathered plaster frontage',(0,0,height/2),(width,2.1,height),cream if index%2 else plaster,group,.04)
    for level in [0,3.3,height-.2]:box('Stepped cornice',(0,-1.1,level+.12),(width+.26,.35,.20),edge,group)
    for column in [-width/2+.18,width/2-.18]:
        box('Moulded facade pilaster',(column,-1.16,height/2),(.20,.20,height),cream,group)
        box('Pilaster foot',(column,-1.2,.23),(.4,.28,.45),edge,group)
    for wx in [-width*.29,width*.29]:
        for wz in [1.6,4.7]:
            if wz+1>height:continue
            box('Dark window reveal',(wx,-1.075,wz),(1.4,.08,1.85),iron,group)
            for side in [-1,1]:
                box('Faded green shutter',(wx+side*.36,-1.17,wz),(.64,.12,1.76),green,group)
                for slat in range(7):box('Shutter louvre',(wx+side*.36,-1.25,wz-.66+slat*.21),(.56,.055,.06),edge if slat%5==0 else green,group,.005)
            box('Window stone sill',(wx,-1.22,wz-.99),(1.65,.35,.12),cream,group)
    box('Shop awning timber',(0,-1.65,3.08),(width-.4,1.3,.12),wood,group)
    for stripe in range(8):box('Faded canvas stripe',(-width*.42+stripe*width*.12,-1.67,3.16),(width*.12,1.25,.08),burgundy if stripe%2 else paper,group,.006)
    box('Shop name board',(0,-1.2,3.65),(width-.4,.12,.56),wood,group)
    names=['BOSE & SONS','MITRA BOOKSELLER','CALCUTTA PROVISIONS','THE INK MERCHANT','GHOSH TAILOR','BENGAL PRESS','DATTA & CO.']
    text(names[index%len(names)],(0,-1.28,3.49),.23,group)
    box('First floor balcony',(0,-1.7,3.36),(width-.25,1.1,.16),edge,group)
    for rail in range(14):rod('Balcony iron baluster',(-width*.45+rail*width*.069,-2.15,3.4),(-width*.45+rail*width*.069,-2.15,4.25),.018,iron,group)
    rod('Balcony handrail',(-width*.46,-2.15,4.25),(width*.46,-2.15,4.25),.032,iron,group)
    for patch in range(8):
        px=RNG.uniform(-width*.42,width*.42);pz=RNG.uniform(.3,height-.5)
        box('Exposed brick patch',(px,-1.065,pz),(.25,.015,.08),ochre,group,.002)
for i,x in enumerate([-24,-16,-8,0,8,16,24]):facade(x,15,7.4,6.5+(i%3)*.9,index=i)
# A real opposing frontage beyond the tram road, facing the bureau rather than away from it.
for i,x in enumerate([-24,-16,-8,0,8,16,24]):facade(x,-16.2,7.4,6.6+(i%2)*.8,math.pi,index=(i+2)%7)
for y in [-12.3,-13.1]:
    box('Opposite pavement',(0,y,-.015),(49,.78,.12),cream,root,.015)
    for x in range(-24,25):box('Opposite pavement joint',(x,y,.048),(.012,.75,.008),stone,root,.001)
facade(-23,-3,8.5,8,math.pi/2,1);facade(23,-3,8.5,7.2,-math.pi/2,4)
for i,x in enumerate([-15,-10,10,15]):
    stall=empty('Street market stall',root,(x,-7.1,0))
    box('Market display',(0,0,.8),(3,1.15,.25),wood,stall)
    for sx in [-1.32,1.32]:
        for sy in [-.42,.42]:box('Market leg',(sx,sy,.42),(.10,.10,.84),edge,stall)
        rod('Canopy support',(sx,.35,.8),(sx,.35,2.8),.045,wood,stall)
    for stripe in range(6):box('Market fabric',(-1.3+stripe*.52,0,2.72),(.54,1.75,.1),green if (stripe+i)%2 else paper,stall,.007)
    for item in range(14):
        px=RNG.uniform(-1.15,1.15);py=RNG.uniform(-.38,.38)
        ball('Market fruit',(px,py,1.02),(RNG.uniform(.09,.16),.10,.12),ochre if i%2 else burgundy,stall)
    text(['FRUIT & BETEL','OLD BOOKS','FISH MARKET','FLOWERS'][i],(0,-.61,1.3),.16,stall)
for x,y in [(-9,2),(11,3),(-18,-10),(18,-10)]:
    rod('Street gas lamp',(x,y,0),(x,y,4.8),.07,iron,root)
    box('Lamp plinth',(x,y,.18),(.32,.32,.36),edge,root)
    box('Opal lamp glass',(x,y,4.4),(.33,.33,.55),paper,root)
    box('Lamp pagoda cap',(x,y,4.75),(.48,.48,.12),iron,root)
    for dx in [-.19,.19]:rod('Lamp brass edge',(x+dx,y-.19,4.15),(x+dx,y-.19,4.7),.017,brass,root)
for x,y in [(-13,1),(14,7)]:
    rod('Banyan trunk',(x,y,-.1),(x+.2,y,5.5),.4,wood,root)
    for i in range(6):
        angle=i*math.tau/6;end=(x+math.cos(angle)*2.8,y+math.sin(angle)*2.4,5.6+(i%2))
        rod('Banyan branch',(x,y,3.4),end,.13,wood,root)
        ball('Banyan leaf crown',end,(2.0,1.7,.9),leaf,root)
        rod('Banyan hanging root',(end[0],end[1],4.8),(end[0],end[1],.1),.018,edge,root)
for y in [-10,7]:
    for x in [-18,0,18]:rod('Overhead cable',(x,y,6.5),(x+18,y,6.35),.018,iron,root)
text('BHOOTNATH LANE',(0,12.7,6.9),.42)
exec(compile((ROOT/'scripts/street_detail.py').read_text(encoding='utf-8'),'street details','exec'))
publish('calcutta-street')
if '--street-only' in __import__('sys').argv:
    exec(compile((ROOT/'scripts/save_neighbourhood_source.py').read_text(encoding='utf-8'),'save street source','exec'))
    raise SystemExit(0)

begin('office-stairs')
for i in range(11):
    z=(i+1)*.15;y=-.95+i*.3
    box('Safe oak stair tread',(4.4,y,z-.055),(1.6,.33,.11),wood,root,.012)
    box('Brass anti-slip nosing',(4.4,y-.16,z+.008),(1.62,.035,.025),brass,root,.004)
    box('Stair riser',(4.4,y+.13,z-.075),(1.55,.035,.15),edge,root,.006)
box('Upper records landing',(4.4,2.85,1.585),(1.9,1.3,.13),wood,root)
for x in [3.55,5.25]:
    rod('Continuous stair handrail',(x,-1.1,.85),(x,2.25,2.5),.055,edge,root)
    for i in range(7):rod('Stair baluster',(x,-.9+i*.48,.1+i*.24),(x,-.9+i*.48,.85+i*.24),.023,iron,root)
    rod('Landing handrail',(x,2.25,2.5),(x,3.4,2.5),.055,edge,root)
    for y in [2.4,2.9,3.35]:rod('Landing post',(x,y,1.65),(x,y,2.5),.035,iron,root)
box('Upper landing records shelf',(4.4,3.5,2.25),(1.35,.25,1.2),edge,root)
for i in range(9):box('Landing bundled file',(3.86+i*.13,3.32,2.3),(.10,.29,.52),burgundy if i%3 else paper,root,.004)
text('UPPER RECORDS',(4.4,3.30,3.0),.13)
publish('office-stairs')

begin('lane-bench')
for y in [-.22,0,.22]:box('Weathered bench slat',(0,y,.64),(2.1,.17,.08),wood,root,.025)
for x in [-.87,.87]:
    box('Cast iron bench leg',(x,0,.31),(.11,.5,.62),iron,root)
    rod('Bench back upright',(x,.27,.6),(x,.34,1.35),.035,iron,root)
    rod('Bench armrest',(x,-.22,.93),(x,.25,.93),.045,edge,root)
for z in [.93,1.17]:box('Bench backrest slat',(0,.32,z),(2.1,.10,.15),wood,root,.025)
for x in [-.86,.86]:
    for z in [.93,1.17]:ball('Bench brass bolt',(x,.255,z),(.025,.015,.025),brass,root)
publish('lane-bench')

begin('tea-cart')
box('Cart painted cabinet',(0,0,.78),(2.8,1.12,.72),green,root,.045)
box('Cart teak counter',(0,0,1.19),(3.0,1.3,.15),wood,root,.045)
for x in [-.9,0,.9]:
    box('Cart recessed panel',(x,-.58,.78),(.76,.04,.47),edge,root)
    box('Cart painted inset',(x,-.61,.78),(.64,.022,.36),green,root)
for x in [-1.45,1.45]:
    ring('Spoked cart wheel',(x,0,.45),.43,iron,rotation=(0,math.pi/2,0),thick=.035)
    rod('Cart wheel hub',(x-.05,0,.45),(x+.05,0,.45),.08,brass,root)
    for i in range(12):
        angle=i*math.tau/12;rod('Cart wheel spoke',(x,0,.45),(x,math.cos(angle)*.42,.45+math.sin(angle)*.42),.014,edge,root)
    for y in [-.45,.45]:rod('Canopy brass post',(x,y,1.2),(x,y,2.9),.035,brass,root)
for stripe in range(10):box('Burgundy canvas stripe',(-1.45+stripe*.32,0,2.86),(.33,1.75,.09),burgundy if stripe%2 else paper,root,.012)
text('HARIPADA’S CHA',(0,-.91,2.55),.19)
text('HOT TEA · TWO PAISA',(0,-.635,.80),.12)
ball('Hammered brass kettle',(-.7,.02,1.48),(.28,.24,.25),brass,root)
rod('Kettle lid',(-.7,.02,1.67),(-.7,.02,1.72),.16,brass,root)
rod('Kettle spout',(-.5,-.06,1.47),(-.27,-.12,1.65),.055,brass,root)
ring('Kettle handle',(-.7,.13,1.68),.20,iron,rotation=(math.pi/2,0,0))
box('Coal stove',(-.7,.02,1.30),(.66,.56,.16),iron,root)
for i in range(6):
    x=.05+(i%3)*.23;y=-.27+(i//3)*.25
    rod('Earthen tea cup',(x,y,1.28),(x,y,1.42),.075,clay,root)
    rod('Tea surface',(x,y,1.421),(x,y,1.427),.062,wood,root)
for x in [.88,1.14]:
    rod('Glass biscuit jar',(x,.2,1.28),(x,.2,1.73),.12,paper,root)
    rod('Biscuit jar brass lid',(x,.2,1.73),(x,.2,1.78),.13,brass,root)
    for i in range(4):rod('Biscuit stack',(x,.2,1.32+i*.07),(x,.2,1.37+i*.07),.095,ochre,root)
publish('tea-cart')

begin('tea-cup')
rod('Earthen tea cup',(0,0,0),(0,0,.16),.075,clay,root)
ring('Cup lip',(0,0,.16),.073,clay,thick=.008)
rod('Hot tea',(0,0,.162),(0,0,.168),.063,wood,root)
publish('tea-cup')

begin('records-desk')
box('Archive teak table',(-.55,.1,1.02),(4.9,.88,.14),wood,root,.035)
for x in [-2.7,1.6]:
    for y in [-.2,.4]:box('Archive table leg',(x,y,.5),(.13,.13,1),edge,root)
for i in range(12):
    x=-2.6+(i%6)*.78;y=.08;z=1.14+(i//6)*.10
    box('Archive ribbon file',(x,y,z),(.62,.43,.08),burgundy if i%2 else paper,root,.009)
    box('Archive file ribbon',(x,y-.225,z),(.06,.015,.09),green,root,.002)
text('REGISTER OF IMPOSSIBLE AFFAIRS',(-.55,-.36,.78),.12)
publish('records-desk')
exec(compile((ROOT/'scripts/save_neighbourhood_source.py').read_text(encoding='utf-8'),str(ROOT/'scripts/save_neighbourhood_source.py'),'exec'))
