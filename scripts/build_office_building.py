"""Add an enclosing office, upper floor and roof garden; keep the original nine sets."""
from pathlib import Path
import bpy, math, json, ast
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
# Share the material palette and bevelled modelling helpers, in a fresh scene.
bootstrap=(ROOT/'scripts/build_neighbourhood.py').read_text(encoding='utf-8').split("begin('calcutta-street')")[0]
exec(compile(bootstrap,'neighbourhood helpers','exec'))
DATA=json.loads((ROOT/'godot/data/world.json').read_text(encoding='utf-8'))
tiles=material('office washroom ivory tile',(.40,.43,.37))
glass=material('dusty blue window glass',(.075,.13,.14))
porcelain=material('aged glazed porcelain',(.58,.59,.49))
water=material('old enamel cistern',(.13,.24,.20))
def godot(p):return (p[0],-p[2],p[1])
def part(name,at,size,mat=cream,parent=None,bevel=.018):
    return box(name,godot(at),(size[0],size[2],size[1]),mat,parent or root,bevel)
def wall(name,axis,bound,portals,height=5.85):
    # Each wall has a full and a low cutaway version, preserving real door apertures.
    global props,root
    group=empty('Full_'+name,root)
    low=empty('Low_'+name,root)
    extent=5.6 if axis=='z' else 3.65
    holes=[]
    for p in portals:
        x,z=p['at']
        if abs((z if axis=='z' else x)-bound)<.55:
            c=x if axis=='z' else z;w=p.get('width',1.5)/2+.07
            holes.append((c-w,c+w,p.get('level',0),3.18))
    # Windows have solid, dusky glass; interiors never inherit a street panorama.
    if name in ['North','West','East']:
        for c in ([-2.6,2.6] if axis=='z' else [.6]):
            if any(a-1.1<c<b+1.1 for a,b,_,_ in holes):continue
            holes.append((c-.62,c+.62,2.15,1.9))
            at=(c,3.1,bound) if axis=='z' else (bound,3.1,c)
            pane=part('Dusty closed sash',at,(1.22,1.86,.09) if axis=='z' else (.09,1.86,1.22),glass,group)
            for side in [-1,1]:
                x,y,z=at
                if axis=='z':x+=side*.66
                else:z+=side*.66
                part('Teak window jamb',(x,y,z),(.09,2.02,.18) if axis=='z' else (.18,2.02,.09),edge,group)
            for y in [2.12,3.08,4.1]:
                x,_,z=at
                part('Window rail',(x,y,z),(1.4,.09,.18) if axis=='z' else (.18,.09,1.4),edge,group)
    cuts=sorted(set([-extent,extent]+[max(-extent,min(extent,v)) for h in holes for v in h[:2]]))
    for a,b in zip(cuts,cuts[1:]):
        if b-a<.01:continue
        c=(a+b)/2
        ranges=[(0,height)]
        for l,r,base,h in holes:
            if l<c<r:
                ranges=[]
                if base>0:ranges.append((0,base))
                if base+h<height:ranges.append((base+h,height))
                break
        for bottom,top in ranges:
            at=(c,(bottom+top)/2,bound) if axis=='z' else (bound,(bottom+top)/2,c)
            size=(b-a,top-bottom,.22) if axis=='z' else (.22,top-bottom,b-a)
            part('Weathered cream enclosing wall',at,size,cream,group,.022)
            if bottom<1.25:
                cap=min(top,1.25)
                at=(c,cap/2,bound+(.13 if bound<0 else -.13)) if axis=='z' else (bound+(.13 if bound<0 else -.13),cap/2,c)
                part('Green office dado',at,(b-a,cap,.06) if axis=='z' else (.06,cap,b-a),green,group,.012)
                part('Cutaway masonry', (c,.31,bound) if axis=='z' else (bound,.31,c),(b-a,.62,.22) if axis=='z' else (.22,.62,b-a),green,low)
                part('Cutaway teak cap', (c,.65,bound) if axis=='z' else (bound,.65,c),(b-a,.07,.27) if axis=='z' else (.27,.07,b-a),edge,low)
        for y in [5.5,5.72]:
            part('Cornice', (c,y,bound) if axis=='z' else (bound,y,c),(b-a,.10,.32) if axis=='z' else (.32,.1,b-a),edge,group)
    return group
def export_named(name):
    # Batch by wall and material, retaining names for camera cutaways.
    bpy.context.view_layer.update()
    batches=bpy.data.collections.new('Batched '+name);bpy.context.scene.collection.children.link(batches)
    groups=[o for o in props.objects if o.type=='EMPTY' and o.parent==root]
    for group in groups:
        before=set(batches.objects)
        bake_static(group.name,list(group.children_recursive),batches)
        for obj in set(batches.objects)-before:obj.name=group.name+'__'+obj.name
    bpy.ops.object.select_all(action='DESELECT')
    for obj in batches.objects:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(PROPS/(name+'.glb')),use_selection=True,export_format='GLB',export_animations=False,export_image_format='JPEG')
    batches.hide_render=batches.hide_viewport=True;props.hide_render=props.hide_viewport=True
    print('BUILDING_ASSET',name,flush=True)

import sys
for id,data in DATA.items():
    if '--detail' in sys.argv and (PROPS/('shell-'+id+'.glb')).exists():continue
    if data.get('outside'):continue
    begin('shell-'+id)
    height=6.65 if id=='corridor' else 5.85
    for name,axis,bound in [('North','z',-3.65),('South','z',3.65),('West','x',-5.6),('East','x',5.6)]:wall(name,axis,bound,data['portals'],height)
    roof=empty('Roof',root)
    part('Office ceiling',(0,height,0),(11.4,.18,7.5),plaster,roof)
    for x in [-4,-2,0,2,4]:part('Ceiling teak joist',(x,height-.2,0),(.14,.22,7.3),edge,roof)
    export_named('shell-'+id)

def spun(name,profile,at,mat,n=48):
    verts=[(r*math.cos(j*math.tau/n),r*math.sin(j*math.tau/n),z) for z,r in profile for j in range(n)]
    faces=[(k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j) for k in range(len(profile)-1) for j in range(n)]
    mesh_object(name,verts,faces,at,mat,root,True)

begin('potted-plant')
spun('Thrown earthenware',[(.01,.185),(.05,.185),(.08,.173),(.355,.273),(.37,.295),(.43,.295),(.44,.262),(.37,.247)],(0,0,0),clay)
for z,r in [(.055,.186),(.315,.261),(.34,.267),(.41,.296)]:
    ring('Painted chalk line',(0,0,z),r,paper,thick=.007)
rod('Peaty soil',(0,0,.39),(0,0,.415),.26,wood,root)
spring=material('Young lime fronds',(.24,.36,.079))
vein=material('Cream leaf rib',(.36,.44,.135))
for i in range(18):
    a=i*2.39996
    out=Vector((math.cos(a),math.sin(a),0));side=Vector((-out.y,out.x,0));up=Vector((0,0,1))
    reach=.66-i*.024;rise=.27+i*.04
    def mid(t):return out*(.04+reach*t**1.26)+up*(.408+t*rise+.34*math.sin(t*math.pi*.91))
    verts=[];faces=[]
    for j in range(13):
        t=j/12;w=(.001+.112*math.sin(t*math.pi)**.78)*(1.0 if i<13 else .74)
        for s in [-1,-.48,0,.48,1]:
            verts.append(mid(t)+side*s*w+up*(abs(s)*w*.39+w*s*math.sin(t*6+i)*.39))
        if j:
            for k in range(j*5-5,j*5-1):faces.append((k,k+5,k+6,k+1))
    mesh_object('Folded lanceolate blade',verts,faces,(0,0,0),[leaf,green,spring,leaf][i%4],root,True)
    # One thin double-sided ribbon for the midrib and herringbone veins.
    veins=[];faces=[]
    for j in range(13):
        v=mid(j/12)+up*.004
        veins.extend([v+side*.005,v-side*.005])
        if j:faces.append((j*2-2,j*2-1,j*2+1,j*2))
        if j in [3,5,7,9]:
            for s in [-1,1]:
                faces.append((2*j,2*j+3,26+len([f for f in faces if len(f)==3])))
    veins.extend(verts[(j+2)*5+2+s*2]+up*.004 for j in [3,5,7,9] for s in [-1,1])
    mesh_object('Variegated ribs',veins,faces,(0,0,0),vein,root)
for i in range(4):
    tip=Vector((.17*math.cos(i*1.65),.17*math.sin(i*1.65),1.37+i*.058))
    rod('Inflorescence',(0,0,.42),tip,.009,green,root)
    for j in range(5):
        a=j*math.tau/5
        bud=ball('Star blossom',tip+Vector((.027*math.cos(a),.027*math.sin(a),0)),(.034,.02,.016),paper,root)
        bud.rotation_euler.z=a
    ball('Pollen',tip+Vector((0,0,.013)),(.017,.017,.017),ochre,root)
publish('potted-plant')

begin('office-stairs')
# Two flights with 11 x 15 cm risers each: a proper 3.3 m storey and shared landing.
for side,x in enumerate([3.65,4.85]):
    for i in range(11):
        gz=1.15-i*.3 if side==0 else -1.85+i*.3
        y=(i+1)*.15+side*1.65
        part('Oak stair tread',(x,y-.055,gz),(1.05,.11,.33),wood)
        part('Brass stair nosing',(x,y+.008,gz+(.16 if side==0 else -.16)),(1.07,.025,.035),brass,bevel=.004)
    # Rails are continuous along each outer edge; the inner rail stops at the turn.
    for dx in [-.53,.53]:
        a=(x+dx,.91+side*1.65,1.3 if side==0 else -2.0)
        b=(x+dx,2.56+side*1.65,-2.0 if side==0 else 1.3)
        rod('Stair handrail',godot(a),godot(b),.035,edge,root)
        for i in range(7):
            gz=(1.2-i*.5) if side==0 else (-1.9+i*.5);y=side*1.65+.12+i*.25
            rod('Stair iron baluster',godot((x+dx,y,gz)),godot((x+dx,y+.82,gz)),.018,iron,root)
part('Half landing',(4.25,1.585,-2.5),(2.3,.13,1.1),wood)
part('Upper landing',(4.85,3.235,2.4),(1.12,.13,2.45),wood)
for x in [3.12,5.38]:
    rod('Half landing back rail',godot((x,1.65,-3)),godot((x,2.55,-3)),.035,iron,root)
rod('Half landing handrail',godot((3.12,2.55,-3)),godot((5.38,2.55,-3)),.035,edge,root)
for z in [1.7,2.3,2.9,3.4]:rod('Upper landing guard',godot((4.29,3.3,z)),godot((4.29,4.2,z)),.024,iron,root)
rod('Upper landing handrail',godot((4.29,4.2,1.4)),godot((4.29,4.2,3.5)),.04,edge,root)
publish('office-stairs')

def room_floor(name):
    begin(name)
    part('Office floor slab',(0,-.12,0),(11.9,.24,8),stone)
    for x in range(-11,12):
        for z in range(-7,8):
            part('Old checker tile',(x*.48,.018,z*.48),(.475,.035,.475),tiles if (x+z)%2 else stone,bevel=.003)
def sign(value,at,size=.18):text(value,godot(at),size)

room_floor('upper-hall')
part('Landing writing table',(-2.7,.96,-2.05),(2,.12,.75),wood)
for x in [-3.5,-1.9]:part('Table leg',(x,.46,-2.05),(.1,.92,.65),edge)
for i in range(5):part('Staff register',(-3.3+i*.3,1.06,-2.05),(.24,.10,.43),burgundy if i%2 else paper)
sign('UPPER FLOOR · STAFF FACILITIES',(-2.6,2.6,-3.47),.22)
sign('WASHROOM  ←      TERRACE  ↑',(1.4,2.0,-3.46),.15)
publish('upper-hall')

room_floor('washroom')
# Period high-cistern toilets, partitioned cubicles, chain pulls and old ceramic sinks.
for x in [1.3,3.4]:
    part('Cubicle partition',(x-1.04,1.12,-2.4),(.10,2.24,2.25),green)
    part('Cistern',(x,2.65,-3.1),(.74,.55,.40),water)
    rod('Flush downpipe',godot((x,2.39,-3.12)),godot((x,.65,-3.12)),.045,brass,root)
    ball('Porcelain toilet',godot((x,.47,-2.6)),(.38,.52,.38),porcelain,root)
    ring('Dark wooden toilet seat',godot((x,.72,-2.58)),.30,wood,rotation=(0,0,0),thick=.055)
    rod('Cistern pull chain',godot((x+.43,2.64,-3.0)),godot((x+.43,1.40,-3.0)),.012,brass,root)
    ball('Chain wooden pull',godot((x+.43,1.35,-3.0)),(.055,.055,.10),edge,root)
    part('Half cubicle door',(x,1.03,-1.26),(1.75,1.9,.09),green)
    part('Cubicle brass latch',(x+.62,1.2,-1.18),(.23,.04,.07),brass)
for z in [-2.15,-.35]:
    part('Wash basin pedestal',(-4.35,.48,z),(.32,.96,.32),porcelain)
    ball('Wash basin',godot((-4.35,1.02,z)),(.43,.55,.14),porcelain,root)
    rod('Brass tap neck',godot((-4.65,1.08,z)),godot((-4.65,1.36,z)),.035,brass,root)
    rod('Brass tap spout',godot((-4.65,1.36,z)),godot((-4.37,1.36,z)),.035,brass,root)
    part('Foxed mirror',(-5.42,2.1,z),(.08,1.23,.92),glass)
    for yy in [1.44,2.76]:part('Mirror teak frame',(-5.37,yy,z),(.13,.09,1.08),edge)
sign('STAFF WASHROOM',(0,2.7,-3.47),.22)
sign('PLEASE RETURN BORROWED REFLECTIONS',(0,2.28,-3.47),.12)
publish('washroom')

room_floor('terrace')
for bound in [-5.6,5.6]:part('Terrace side parapet',(bound,.55,0),(.25,1.1,7.5),cream)
part('Terrace front parapet',(0,.55,-3.65),(11.4,1.1,.26),cream)
for x in [-3.2,3.2]:part('Terrace entry parapet',(x,.45,3.6),(4.8,.9,.27),cream)
# A cast-iron roof cistern. Its inspection passage is wide enough to walk behind.
cx,cz=-3.55,-1.12
def pipe(a,b,r=.03,mat=iron):
    rod('Riveted ironwork',godot((cx+a[0],a[1],cz+a[2])),godot((cx+b[0],b[1],cz+b[2])),r,mat,root)
for s in [-1,1]:
    for t in [-1,1]:
        part('Tank cast shoe',(cx+s*.68,.12,cz+t*.68),(.31,.19,.31),stone)
        pipe((s*.68,.14,t*.68),(s*.68,.95,t*.68),.075)
        pipe((s*.68,.15,t*.68),(-s*.68,.93,t*.68),.027)
    part('Riveted girder',(cx,.9,cz+s*.68),(1.92,.13,.18),iron)
spun('Oxidised cast iron cistern',[(.93,.01),(.94,1),(.99,1.04),(2.74,1.04),(2.81,1.08),(2.85,1.08),(2.91,.96),(3.02,.37),(3.02,0)],godot((cx,0,cz)),water,64)
for h in [.96,1.14,1.84,2.58,2.8]:
    ring('Hoop iron',godot((cx,h,cz)),1.044,iron,thick=.032)
for i in range(28):
    a=i*math.tau/28;x,z=math.cos(a)*1.044,math.sin(a)*1.044
    if i%4==0:pipe((x,1,z),(x,2.77,z),.026,green)
    for h in [1.22,1.76,2.5]:
        ball('Cistern bolt',godot((cx+x,h,cz+z)),(.025,.025,.025),brass,root)
pipe((0,3,0),(0,3.13,0),.33)
pipe((0,3.13,0),(0,3.16,0),.39,brass)
pipe((-.9,2.57,.23),(-1.27,2.57,.23),.065)
pipe((-1.27,2.57,.23),(-1.27,.02,.23),.067)
for h in [.15,1,2.4,2.55]:pipe((-1.27,h,.23),(-1.27,h+.055,.23),.087,brass)
for z in [-.21,.21]:pipe((1.11,.05,z),(1.11,3.12,z),.025)
for j in range(10):pipe((1.11,.29+j*.29,-.21),(1.11,.29+j*.29,.21),.019,brass)
part('Enamel plate',(cx,2.18,cz+1.05),(.96,.47,.06),iron)
sign('C.M.C.   1924',(cx,2.21,cz+1.088),.113)
sign('500  GALLONS',(cx,2.04,cz+1.088),.084)
pipe((0,1.46,1.02),(0,1.46,1.25),.046,brass)
ring('Red stopcock',godot((cx,1.46,cz+1.25)),.17,burgundy,rotation=(math.pi/2,0,0),thick=.028)
for i in range(5):
    a=i*math.tau/5
    pipe((0,1.46,1.25),(.169*math.cos(a),1.46+.169*math.sin(a),1.25),.014,burgundy)
for s in [-1,1]:
    part('Lime coping',(5.6*s,1.12,0),(.36,.12,7.45),edge)
part('Back coping',(0,1.12,-3.65),(11.5,.12,.36),edge)
part('Terrace tea table',(1.6,.77,.2),(1.4,.12,.9),wood)
for x in [1.05,2.15]:part('Table legs',(x,.36,.2),(.1,.72,.68),edge)
for x in [-1.92,4.9]:rod('Clothes line pole',godot((x,0,-.7)),godot((x,3.1,-.7)),.035,iron,root)
rod('Drying line',godot((-1.92,2.95,-.7)),godot((4.9,2.85,-.7)),.009,iron,root)
for i in range(6):part('Drying office dust cloth',(-1.28+i*1.03,2.48,-.7),(.57,.75,.025),paper if i%2 else green,bevel=.005)
sign('DAFTAR-E-AJGUBI · ROOF TERRACE',(0,.77,-3.45),.18)
publish('terrace')

begin('office-building-wings')
# The preserved entrance is the centre; the new wings and roof give it an office footprint.
for x,gap in [(-5.58,(-2.5,-.7)),(5.58,(1.8,3.6))]:
    for a,b in [(-3.45,gap[0]),(gap[1],4.0)]:
        if b-a>.02:
            part('Office courtyard boundary',(x,.74,(a+b)/2),(.25,1.48,b-a),cream)
            part('Courtyard coping',(x,1.52,(a+b)/2),(.34,.10,b-a+.06),edge)
    for z in gap:
        part('Courtyard gate pier',(x,1.6,z),(.34,3.2,.34),plaster)
        part('Gate pier stone cap',(x,3.25,z),(.48,.14,.48),edge)
for x in [-10,10]:
    part('Office side wing',(x,3.25,-7.8),(8,6.5,9),cream)
    for y in [.3,3.25,6.5]:part('Office belt course',(x,y,-3.15),(8.3,.20,.4),edge)
    for wx in [x-2.3,x,x+2.3]:
        for y in [1.7,4.8]:
            part('Wing shutter reveal',(wx,y,-3.1),(1.25,1.9,.09),iron)
            for side in [-1,1]:part('Wing green shutters',(wx+side*.32,y,-3.01),(.58,1.82,.1),green)
            for s in [-1,1]:
                for j in range(10):
                    o=part('Louvres',(wx+s*.32,y-.72+j*.16,-2.932),(.50,.103,.045),green if j%4 else water,bevel=0)
                    o.rotation_euler.x=-.37
                part('Window surround',(wx+.7*s,y,-3.0),(.095,2.09,.18),cream)
                part('Scrolled sill support',(wx+.48*s,y-1.16,-2.97),(.15,.35,.23),stone)
                part('Butterfly hinge',(wx+.59*s,y+.55*s,-2.91),(.16,.07,.04),iron,bevel=0)
            for h in [-1,1]:
                part('Cut stone lintel',(wx,y+h,-2.93),(1.65,.15,.32),plaster)
            part('Keystone',(wx,y+1.09,-2.8),(.18,.29,.23),edge)
    for j in range(19):part('Dentils',(x-3.6+.4*j,6.27,-2.99),(.23,.24,.37),plaster,bevel=0)
    for wx in [x-3.7,x+3.7]:part('Wing pilaster',(wx,3.25,-2.99),(.25,6.5,.30),plaster)
part('Office roof cornice',(0,6.55,-7.7),(28.4,.28,9.3),edge)
part('Office roof',(0,6.76,-7.8),(28,.15,9.1),stone)
for x in [-13.8,13.8]:part('Roof parapet',(x,7.15,-7.8),(.24,.72,9.2),cream)
part('Roof front balustrade',(0,7.15,-3.3),(28,.72,.24),cream)
for x in range(-13,14):part('Roof coping',(x,7.55,-3.3),(.8,.10,.4),edge)
publish('office-building-wings')

begin('ghost-register')
part('Levitation book cover',(0,0,0),(.52,.07,.38),burgundy)
part('Levitation book pages',(0,.045,0),(.47,.035,.34),paper)
for i in range(5):part('Ledger ruled line',(0,.065,-.13+i*.06),(.36,.003,.008),wood,bevel=.001)
publish('ghost-register')
begin('ghost-fish')
ball('Silver fish',(0,0,0),(.25,.075,.10),brass,root)
for side in [-1,1]:
    fin=part('Fish tail',(.27,0,side*.07),(.18,.035,.13),green);fin.rotation_euler.y=side*.5
ball('Fish eye',(-.15,-.067,.035),(.024,.012,.024),iron,root)
for side in [-1,1]:
    for i in range(7):
        fin=ball('Silver scales',(-.1+i*.04,side*.068,.0),(.031,.01,.043),water if i%2 else tiles,root)
    ball('Fish eye',(-.15,side*.071,.035),(.029,.013,.029),iron,root)
    for i in range(5):rod('Dorsal spine',(.015+i*.027,0,.07),(.072+i*.027,0,.136-i*.008),.009,brass,root)
publish('ghost-fish')

# A separate editable module library; no linked fonts or modifications to the original scene.
bpy.ops.wm.read_factory_settings(use_empty=True)
modules=['office-stairs','potted-plant','upper-hall','washroom','terrace','office-building-wings','ghost-register','ghost-fish']+['shell-'+id for id,d in DATA.items() if not d.get('outside')]
for asset in modules:
    old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(PROPS/(asset+'.glb')))
    collection=bpy.data.collections.new('BUILDING MODULE · '+asset);bpy.context.scene.collection.children.link(collection)
    for obj in set(bpy.data.objects)-old:
        for prev in list(obj.users_collection):prev.objects.unlink(obj)
        collection.objects.link(obj)
    collection.hide_render=collection.hide_viewport=asset!='office-building-wings'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/office-building.blend'))
print('BUILDING_SOURCE_SAVED',flush=True)
