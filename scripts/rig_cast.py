"""Add a skinned, articulated cast to the existing Blender project."""
import bpy, math, random, json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"public/assets/cast"
OUT.mkdir(parents=True,exist_ok=True)
random.seed(1897)
scene=bpy.context.scene
scene.render.fps=24
collection=bpy.data.collections.new("CAST · articulated ensemble")
scene.collection.children.link(collection)

def mat(name,color,rough=.8,metal=0):
    m=bpy.data.materials.new("Cast / "+name)
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*color,1)
    p.inputs["Roughness"].default_value=rough
    p.inputs["Metallic"].default_value=metal
    p.inputs["Specular IOR Level"].default_value=.28
    # Procedural cloth grain remains in the editable project.
    noise=m.node_tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value=95
    bump=m.node_tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value=.13
    bump.inputs["Distance"].default_value=.006
    m.node_tree.links.new(noise.outputs["Fac"],bump.inputs["Height"])
    m.node_tree.links.new(bump.outputs["Normal"],p.inputs["Normal"])
    return m
SKIN=mat("warm umber skin",(.48,.265,.142),.7)
PALE=mat("warm amber skin",(.62,.37,.19),.72)
IVORY=mat("unbleached muslin",(.70,.61,.43),.94)
GREEN=mat("worn green waistcoat",(.10,.19,.13))
RED=mat("burgundy waistcoat",(.26,.069,.055))
BLUE=mat("indigo frock coat",(.075,.13,.19))
BLACK=mat("hair and shoe leather",(.038,.022,.013),.64)
BRASS=mat("spectacle brass",(.42,.28,.10),.53,.48)
EYE=mat("ink eyes",(.012,.009,.005),.38)
WHITE=mat("eye ivory",(.86,.79,.61),.48)
FUR=mat("ginger fur",(.48,.23,.075),.92)
MUZZLE=mat("cat cream",(.78,.65,.43),.92)
FEATHER=mat("crow blue black",(.034,.065,.088),.72)
FEATHER_HI=mat("crow feather edges",(.06,.11,.15),.81)
PAPER=mat("documents",(.69,.59,.40),.93)

parts=[]; rig=None
def attach(obj,bone,material):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    collection.objects.link(obj)
    obj.data.materials.append(material)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    group=obj.vertex_groups.new(name=bone)
    group.add(list(range(len(obj.data.vertices))),1,"REPLACE")
    mod=obj.modifiers.new("Armature","ARMATURE"); mod.object=rig
    obj.parent=rig
    parts.append(obj)
    return obj

def sphere(name,at,scale,material,bone,seg=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=12,radius=1,location=at)
    o=bpy.context.object; o.name=name; o.scale=scale
    for p in o.data.polygons:p.use_smooth=True
    return attach(o,bone,material)

def tube(name,a,b,r,material,bone,r2=None):
    a,b=Vector(a),Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r,radius2=r if r2 is None else r2,depth=(b-a).length,location=(a+b)/2)
    o=bpy.context.object;o.name=name;o.rotation_euler=(b-a).to_track_quat("Z","Y").to_euler()
    for p in o.data.polygons:p.use_smooth=True
    return attach(o,bone,material)

def box(name,at,size,material,bone):
    bpy.ops.mesh.primitive_cube_add(size=1,location=at)
    o=bpy.context.object;o.name=name;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bevel=o.modifiers.new("Rounded sewn edge","BEVEL");bevel.width=.018;bevel.segments=2
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    return attach(o,bone,material)

def ring(name,at,r,material,bone):
    bpy.ops.mesh.primitive_torus_add(major_segments=24,minor_segments=8,major_radius=r,minor_radius=.012,location=at,rotation=(math.pi/2,0,0))
    return attach(bpy.context.object,bone,material)

def make_rig(id,h):
    global rig
    data=bpy.data.armatures.new(id+" skeleton")
    rig=bpy.data.objects.new("cast-"+id,data);collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bones={}
    def bone(name,a,b,parent=None):
        n=data.edit_bones.new(name);n.head=Vector(a)*h;n.tail=Vector(b)*h
        if parent:n.parent=bones[parent]
        bones[name]=n
    bone("hips",(0,0,.40),(0,0,.48))
    bone("spine",(0,0,.48),(0,0,.61),"hips")
    bone("chest",(0,0,.61),(0,0,.74),"spine")
    bone("neck",(0,0,.74),(0,0,.80),"chest")
    bone("head",(0,0,.80),(0,0,.97),"neck")
    for side,sgn in (("L",-1),("R",1)):
        x=sgn
        bone("shoulder."+side,(x*.04,0,.71),(x*.15,0,.71),"chest")
        bone("arm."+side,(x*.15,0,.71),(x*.21,-.015,.54),"shoulder."+side)
        bone("forearm."+side,(x*.21,-.015,.54),(x*.23,-.055,.41),"arm."+side)
        bone("hand."+side,(x*.23,-.055,.41),(x*.23,-.065,.36),"forearm."+side)
        for i in range(4):
            bone(f"finger{i}."+side,(x*(.208+i*.016),-.072,.37),(x*(.208+i*.016),-.082,.325),"hand."+side)
        bone("thumb."+side,(x*.20,-.062,.40),(x*.178,-.09,.36),"hand."+side)
        bone("thigh."+side,(x*.085,0,.43),(x*.087,-.016,.23),"hips")
        bone("shin."+side,(x*.087,-.016,.23),(x*.09,0,.062),"thigh."+side)
        bone("foot."+side,(x*.09,0,.062),(x*.09,-.12,.038),"shin."+side)
    bone("tail",(0,.08,.42),(.20,.20,.45),"hips")
    bpy.ops.object.mode_set(mode="OBJECT")
    rig.show_in_front=True
    return rig

CLIPS=["idle","walk","run","backward","start","stop","turn_left","turn_right","look_around","look_at","sit_down","sit","stand_up",
       "write","read","sort","pickup","putdown","open_drawer","search","type","phone","stamp","carry","pass","receive",
       "laugh","angry","confused","surprised","shrug","point","argue","complain","celebrate","disappointed","nervous",
       "stumble","drop","react","approach","retreat","talk"]

def animate(id):
    rig.animation_data_create()
    poses=rig.pose.bones
    for p in poses:p.rotation_mode="XYZ"
    for name in CLIPS:
        action=bpy.data.actions.new(id+" / "+name)
        rig.animation_data.action=action
        duration=32 if name in ("walk","backward","approach","retreat") else 21 if name=="run" else 48
        for frame in range(0,duration+1,3):
            t=frame/duration; wave=math.sin(t*math.tau); pulse=math.sin(t*math.pi)
            for p in poses:p.rotation_euler=(0,0,0);p.location=(0,0,0)
            def rot(n,x=0,y=0,z=0):poses[n].rotation_euler=(x,y,z)
            rot("chest",.018*wave,0,.01*wave)
            rot("head",.015*wave,.012*wave,0)
            for side,s in (("L",1),("R",-1)):
                if name in ("walk","run","backward","approach","retreat"):
                    speed=1.1 if name=="run" else .57
                    sign=-1 if name=="backward" else 1
                    cycle=wave*s*sign
                    rot("thigh."+side,speed*cycle)
                    rot("shin."+side,-max(0,-cycle)*speed*.95)
                    rot("foot."+side,-max(0,cycle)*.19)
                    rot("arm."+side,-cycle*.43)
                    rot("forearm."+side,-.16-abs(wave)*.13)
                    poses["hips"].location.y=abs(wave)*.017
                if name in ("sit","sit_down","stand_up"):
                    amount=1 if name=="sit" else t if name=="sit_down" else 1-t
                    rot("thigh."+side,-1.35*amount)
                    rot("shin."+side,1.29*amount)
                    poses["hips"].location.y=-.23*amount
                if name in ("write","read","sort","type","carry","phone","stamp","pickup","putdown","open_drawer","search","pass","receive"):
                    rot("arm."+side,-.64-(.18*wave if name in ("sort","search","type") else 0))
                    rot("forearm."+side,-.68)
                    rot("hand."+side,.14*wave if name in ("write","type","stamp") else .12,0,side=="R" and .1*wave or 0)
                    if name=="phone" and side=="R":rot("arm.R",-1.45,0,-.3);rot("forearm.R",-1.5)
                    if name in ("pickup","putdown","open_drawer","pass","receive"):
                        rot("arm."+side,-1.15*pulse);rot("forearm."+side,-.34*pulse)
                if name in ("argue","point","complain","angry","celebrate","shrug","talk"):
                    rot("arm."+side,-(.9 if name=="celebrate" else .45)*(.7+pulse),0,s*(.24 if name!="point" else .06))
                    rot("forearm."+side,-.52-wave*.20)
                    rot("hand."+side,0,.1*wave,.13*wave)
                if name in ("surprised","react"):rot("arm."+side,-.6*pulse,0,s*.4*pulse)
                if name in ("stumble","drop"):rot("arm."+side,-.8*pulse,0,s*.31*wave);rot("thigh."+side,.3*wave*s)
                if name in ("laugh","celebrate"):rot("chest",.08*abs(wave));rot("head",-.07*wave)
                if name in ("confused","nervous","look_around","look_at","turn_left","turn_right","disappointed"):
                    rot("head",.12 if name=="disappointed" else .03,0,wave*.31)
                    rot("neck",0,0,.13*wave)
            if name=="stumble":rot("spine",.25*pulse,0,.12*wave)
            if name in ("pickup","putdown","search"):rot("spine",.23*pulse)
            if name in ("turn_left","turn_right"):rot("hips",0,0,(-1 if name=="turn_left" else 1)*.12*wave)
            for p in poses:
                p.keyframe_insert("rotation_euler",frame=frame,group=p.name)
                if p.name=="hips":p.keyframe_insert("location",frame=frame)
        track=rig.animation_data.nla_tracks.new();track.name=name
        strip=track.strips.new(name,0,action);strip.action_frame_start=0;strip.action_frame_end=duration
        track.mute=True
        rig.animation_data.action=None
    for p in poses:p.rotation_euler=(0,0,0);p.location=(0,0,0)

report={}
for id in ["cat","kakkeshwar","hijibijbij","udo","budho","nyara","owl"]:
    parts=[]
    h=1.75 if id=="cat" else 2.35 if id in ("kakkeshwar","hijibijbij","udo") else 2.17
    if id=="owl":h=1.88
    make_rig(id,h)
    def s(n,p,k,m,b,seg=20):return sphere(id+" / "+n,tuple(v*h for v in p),tuple(v*h for v in k),m,b,seg)
    def c(n,a,b,r,m,bone,r2=None):return tube(id+" / "+n,tuple(v*h for v in a),tuple(v*h for v in b),r*h,m,bone,None if r2 is None else r2*h)
    def q(n,p,k,m,b):return box(id+" / "+n,tuple(v*h for v in p),tuple(v*h for v in k),m,b)
    avian=id in ("kakkeshwar","owl")
    skin=FUR if id=="cat" else FEATHER if avian else PALE if id in ("udo","hijibijbij") else SKIN
    coat=FUR if id=="cat" else FEATHER if id=="owl" else BLUE if id in ("udo","kakkeshwar") else GREEN if id=="hijibijbij" else RED
    wide=.19 if id in ("budho","nyara","cat","owl") else .145
    s("torso",(0,0,.60),(wide,.115,.20),coat,"spine")
    s("shoulder cloth",(0,0,.71),(wide*1.09,.11,.075),coat,"chest")
    s("head",(0,-.008,.854),(.128 if id!="cat" else .16,.119,.142),skin,"head",28)
    s("cheek L",(-.065,-.094,.82),(.057,.045,.055),skin,"head")
    s("cheek R",(.065,-.094,.82),(.057,.045,.055),skin,"head")
    if not avian:
        s("nose",(0,-.132,.849),(.030,.052,.044),skin,"head")
        s("chin",(0,-.045,.757),(.070,.069,.031),skin,"head")
    else:
        c("upper beak",(0,-.10,.843),(0,-.25,.788),.057,BRASS,"head",.004)
        c("lower beak",(0,-.10,.799),(0,-.21,.775),.036,BLACK,"head",.002)
    for side,sign in (("L",-1),("R",1)):
        x=sign
        s("eye socket "+side,(x*.056,-.104,.874),(.049,.029,.048),MUZZLE if id=="cat" else skin,"head")
        s("eye "+side,(x*.056,-.123,.875),(.032,.015,.033),WHITE,"head",20)
        s("iris "+side,(x*.056,-.137,.875),(.015,.009,.022 if id=="cat" else .018),BRASS if avian or id=="cat" else BLACK,"head",16)
        s("pupil "+side,(x*.056,-.144,.875),(.006,.004,.015),EYE,"head",12)
        s("eyelight "+side,(x*.053,-.149,.885),(.005,.003,.005),WHITE,"head",10)
        brow=s("brow "+side,(x*.055,-.119,.916),(.039,.014,.011),BLACK,"head",16)
        if not avian:
            s("ear "+side,(x*.127,-.007,.86),(.027,.025,.045),skin,"head")
        if id not in ("cat","hijibijbij"):
            o=ring(id+" glasses "+side,(x*.056*h,-.149*h,.875*h),.047*h,BRASS,"head")
        s("upper sleeve "+side,(x*.183,0,.635),(.057,.06,.092),coat if avian or id=="udo" else IVORY,"arm."+side)
        s("elbow "+side,(x*.21,-.015,.54),(.048,.045,.048),skin if id=="cat" else coat,"forearm."+side)
        s("fore sleeve "+side,(x*.221,-.032,.483),(.045,.046,.072),skin if id=="cat" else IVORY,"forearm."+side)
        q("cuff "+side,(x*.228,-.052,.416),(.079,.083,.038),IVORY if not avian else BLUE,"forearm."+side)
        s("palm "+side,(x*.232,-.061,.385),(.036,.026,.041),skin,"hand."+side)
        for i in range(4):
            c("finger "+side+str(i),(x*(.208+i*.016),-.072,.37),(x*(.208+i*.016),-.082,.325),.009,skin,f"finger{i}."+side,.006)
            s("knuckle "+side+str(i),(x*(.208+i*.016),-.079,.345),(.009,.010,.009),skin,f"finger{i}."+side,12)
        c("thumb "+side,(x*.20,-.062,.40),(x*.178,-.09,.36),.012,skin,"thumb."+side,.007)
        trouser=FUR if id=="cat" else FEATHER if avian else IVORY
        s("dhoti thigh "+side,(x*.085,0,.34),(.072,.085,.106),trouser,"thigh."+side)
        s("knee "+side,(x*.087,-.015,.232),(.051,.057,.052),trouser,"shin."+side)
        c("calf "+side,(x*.087,-.016,.23),(x*.09,0,.065),.035,skin if not avian else FEATHER,"shin."+side,.026)
        s("shoe "+side,(x*.09,-.042,.037),(.052,.092,.034),MUZZLE if id=="cat" else BLACK,"foot."+side)
        q("shoe strap "+side,(x*.09,-.037,.060),(.096,.032,.016),BRASS if avian else coat,"foot."+side)
        if id=="cat":
            c("pointed ear "+side,(x*.11,0,.947),(x*.16,0,1.103),.066,FUR,"head",.003)
            s("inner ear "+side,(x*.14,-.043,1.019),(.027,.012,.057),RED,"head")
            for j in range(3):c("whisker",(x*.056,-.134,.818-j*.009),(x*.22,-.132,.835-j*.025),.002,IVORY,"head",.0008)
        if avian:
            for j in range(7):
                feather=s("layered feather "+side+str(j),(x*(.142+j*.005),.026,.64-j*.023),(.045,.050,.095),FEATHER_HI if j%2 else FEATHER,"arm."+side)
    # Eyebrow/mouth pieces support additional runtime facial posing.
    s("mouth",(0,-.127,.79),(.042,.014,.009),EYE,"head",16)
    s("lower lip",(0,-.129,.780),(.035,.015,.008),MUZZLE if id=="cat" else skin,"head",16)
    if id not in ("cat","owl","kakkeshwar"):
        for i in range(12):
            phi=math.pi*i/11
            s("hair curl",(.115*math.cos(phi),.01+.06*math.sin(phi),.951),(.027,.031,.035),BLACK,"head",12)
        for sign in (-1,1):
            s("moustache",(sign*.034,-.138,.809),(.046,.019,.013),BLACK,"head",16)
        for i in range(5):
            q("button",(0,-.118,.70-i*.045),(.016,.014,.017),BRASS,"chest" if i<2 else "spine")
        for sign in (-1,1):
            q("waistcoat facing",(sign*.048,-.114,.656),(.047,.025,.18),coat,"chest")
            for j in range(5):
                s("muslin fold",(sign*.085,-.062,.36-j*.026),(.060,.012,.008),IVORY,"thigh.L" if sign<0 else "thigh.R",12)
        q("collar",(0,-.093,.737),(.16,.041,.031),IVORY,"neck")
        q("pocket",(.089,-.115,.614),(.068,.020,.036),coat,"spine")
    if id=="cat":
        s("chest ruff",(0,-.09,.66),(.14,.048,.14),MUZZLE,"chest")
        q("linen scarf",(0,-.116,.736),(.20,.04,.067),IVORY,"neck")
        for i in range(6):
            a=(.03+i*.036,.10,.42+i*.041);b=(.03+(i+1)*.036,.10,.42+(i+1)*.041)
            c("curled tail",a,b,.032,FUR,"tail")
            if i%2:s("tail stripe",b,(.032,.034,.018),BLACK,"tail",12)
        for i in range(5):s("forehead stripe",(0,-.105,.94-i*.012),(.025,.008,.004),BLACK,"head",12)
    if id in ("hijibijbij","udo"):
        q("scarf tail",(.085,-.11,.63),(.06,.03,.26),RED if id=="hijibijbij" else IVORY,"chest")
    if id=="hijibijbij":
        s("folded cap",(0,.01,.984),(.09,.088,.049),GREEN,"head")
    if avian:
        for i in range(5):s("crest",(-.07+i*.035,.028,.979),(.022,.035,.06),FEATHER_HI,"head",12)
    # Join pieces into one skinned mesh with material primitives and named weights.
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:p.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    skinmesh=bpy.context.object;skinmesh.name=id+" · skinned character"
    # Keep one armature modifier after joining.
    for m in list(skinmesh.modifiers)[1:]:
        if m.type=="ARMATURE":skinmesh.modifiers.remove(m)
    animate(id)
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True);skinmesh.select_set(True);bpy.context.view_layer.objects.active=rig
    # Bump nodes are editable Blender detail. glTF receives rough, nonplastic materials.
    links=[]
    for m in skinmesh.data.materials:
        for l in list(m.node_tree.links):
            if l.to_socket.name=="Normal":links.append((m.node_tree,l.from_socket,l.to_socket));m.node_tree.links.remove(l)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(id+".glb")),use_selection=True,export_apply=False,export_format="GLB",
       export_animation_mode="NLA_TRACKS",export_animations=True,export_force_sampling=True,export_frame_range=False,
       export_skins=True,export_meshopt_compression_enable=True)
    for tree,a,b in links:tree.links.new(a,b)
    report[id]={"bones":len(rig.data.bones),"vertices":len(skinmesh.data.vertices),"clips":CLIPS}
    rig.hide_render=True;rig.hide_set(True)
    print("RIGGED",id,report[id]["vertices"],flush=True)
with open(OUT/"manifest.json","w") as f:json.dump(report,f,indent=2)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"art-source/bureau-world.blend"))
