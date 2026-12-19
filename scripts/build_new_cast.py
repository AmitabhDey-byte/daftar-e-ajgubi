"""Add reference-led Byakoron, the green-bearded courier and an original ghost."""
import bpy,math,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
# Reuse the existing rig/animation vocabulary without rebuilding the old cast.
source=(ROOT/'scripts/rig_cast.py').read_text(encoding='utf-8')
exec(compile(source[:source.index('report={}')],str(ROOT/'scripts/rig_cast.py'),'exec'))
collection.name='CAST · Byakoron, Buro and the office ghost'
OUT=ROOT/'public/assets/cast'
manifest=json.loads((OUT/'manifest.json').read_text())
MOSS=mat('Buro green beard',(.095,.23,.075),.96)
MOSS_LIGHT=mat('Buro beard strands',(.18,.30,.085),.94)
GOAT=mat('Byakoron cream fur',(.64,.52,.34),.96)
HORN=mat('Byakoron ridged horn',(.20,.13,.055),.8)
GHOST=mat('ghost old office muslin',(.18,.38,.32),.98)
GLOW=mat('ghost phosphor',(.4,.86,.64),.7)
gp=GLOW.node_tree.nodes.get('Principled BSDF');gp.inputs['Emission Color'].default_value=(.3,.9,.6,1);gp.inputs['Emission Strength'].default_value=2
CHALK=mat('Buro chalk',(.8,.77,.55),.99)

def label(text,at,size,material,bone):
    curve=bpy.data.curves.new('Certificate lettering','FONT');curve.body=text;curve.size=size;curve.align_x='CENTER';curve.extrude=.0015
    obj=bpy.data.objects.new('Byakoron / '+text,curve);collection.objects.link(obj)
    obj.location=at;obj.rotation_euler=(math.pi/2,0,0)
    bpy.context.view_layer.objects.active=obj;obj.select_set(True)
    bpy.ops.object.convert(target='MESH');attach(bpy.context.object,bone,material)

for id,h in [('byakoron',2.35),('old_man',1.52),('ghost',2.6)]:
    parts=[]
    make_rig(id,h)
    def s(n,p,k,m,b,seg=24):return sphere(id+' / '+n,tuple(v*h for v in p),tuple(v*h for v in k),m,b,seg)
    def c(n,a,b,r,m,bone,r2=None):return tube(id+' / '+n,tuple(v*h for v in a),tuple(v*h for v in b),r*h,m,bone,None if r2 is None else r2*h)
    def q(n,p,k,m,b):return box(id+' / '+n,tuple(v*h for v in p),tuple(v*h for v in k),m,b)
    fur=GOAT if id=='byakoron' else PALE if id=='old_man' else GHOST
    coat=RED if id=='byakoron' else IVORY if id=='old_man' else GHOST
    s('ribcage',(0,.015,.60),(.19,.13,.20),coat,'spine')
    s('shoulders',(0,.01,.71),(.21,.125,.065),coat,'chest')
    s('head',(0,-.008,.85),(.145,.115,.153),fur,'head',32)
    s('cheek L',(-.075,-.089,.81),(.055,.05,.063),fur,'head')
    s('cheek R',(.075,-.089,.81),(.055,.05,.063),fur,'head')
    if id!='ghost':
        s('nose',(0,-.133,.846),(.034,.058,.05),fur,'head')
        s('chin',(0,-.05,.765),(.068,.075,.04),fur,'head')
    for side,sign in [('L',-1),('R',1)]:
        x=sign
        s('eye socket '+side,(x*.057,-.107,.876),(.047,.03,.05),fur,'head')
        s('eye '+side,(x*.057,-.129,.876),(.032,.016,.032),GLOW if id=='ghost' else WHITE,'head')
        s('pupil '+side,(x*.057,-.146,.876),(.007 if id=='byakoron' else .012,.007,.022),EYE,'head',16)
        s('eye glint '+side,(x*.054,-.153,.886),(.004,.003,.005),WHITE,'head',12)
        s('brow '+side,(x*.057,-.122,.919),(.041,.012,.011),MOSS if id=='old_man' else BLACK,'head')
        if id=='old_man':s('large ear '+side,(x*.146,-.012,.85),(.043,.03,.065),fur,'head')
        s('sleeve '+side,(x*.183,0,.635),(.059,.065,.097),coat,'arm.'+side)
        s('elbow '+side,(x*.21,-.015,.54),(.047,.047,.047),fur,'forearm.'+side)
        s('forearm '+side,(x*.221,-.035,.481),(.043,.045,.074),fur if id!='ghost' else coat,'forearm.'+side)
        q('cuff '+side,(x*.228,-.052,.416),(.08,.08,.032),IVORY if id!='ghost' else coat,'forearm.'+side)
        s('hand '+side,(x*.232,-.061,.384),(.04,.03,.045),fur,'hand.'+side)
        for finger in range(4):
            c('finger '+side+str(finger),(x*(.208+finger*.016),-.072,.37),(x*(.208+finger*.016),-.082,.325),.009,fur,f'finger{finger}.'+side,.006)
        c('thumb '+side,(x*.20,-.062,.4),(x*.18,-.09,.355),.012,fur,'thumb.'+side,.007)
        if id!='ghost':
            s('dhoti '+side,(x*.085,0,.337),(.078,.089,.11),IVORY,'thigh.'+side)
            s('knee '+side,(x*.087,-.016,.231),(.05,.056,.05),fur,'shin.'+side)
            c('shin '+side,(x*.087,-.016,.23),(x*.09,0,.062),.033,fur,'shin.'+side,.024)
            s('hoof' if id=='byakoron' else 'sandal '+side,(x*.09,-.04,.035),(.052,.09,.035),HORN if id=='byakoron' else BLACK,'foot.'+side)
            if id=='byakoron':c('cloven hoof seam',(x*.09,-.128,.016),(x*.09,-.126,.058),.003,BLACK,'foot.'+side,.002)
            else:q('sandal strap '+side,(x*.09,-.042,.06),(.09,.03,.017),BRASS,'foot.'+side)
    s('mouth',(0,-.133,.789),(.04,.014,.009),EYE,'head',16)
    if id=='byakoron':
        s('long goat muzzle',(0,-.153,.813),(.075,.096,.069),GOAT,'head',28)
        for sign in [-1,1]:
            s('nostril',(sign*.029,-.237,.823),(.012,.008,.008),BLACK,'head',16)
            s('long goat ear',(sign*.178,-.013,.86),(.095,.035,.035),GOAT,'head')
            for j in range(9):
                a=(sign*(.085+j*.008),.013+j*.009,.957+j*.022)
                b=(sign*(.085+(j+1)*.008),.013+(j+1)*.009,.957+(j+1)*.022)
                c('curving horn',a,b,.031-j*.0024,HORN,'head',.029-j*.0024)
                s('horn ridge',a,(.032-j*.0024,.029-j*.0024,.009),BRASS if j%4==0 else HORN,'head',16)
        for j in range(12):
            x=(j-5.5)*.009
            c('long goat beard',(x,-.17,.78),(x*.55,-.14,.617+abs(x)*.5),.017,IVORY,'head',.002)
        for sign in [-1,1]:q('waistcoat facing',(sign*.051,-.124,.655),(.056,.026,.19),RED,'chest')
        for j in range(4):q('brass coat button',(0,-.14,.69-j*.047),(.017,.016,.018),BRASS,'chest')
        for sign in [-1,1]:c('certificate cord',(sign*.10,-.118,.73),(sign*.045,-.156,.59),.006,BRASS,'chest',.006)
        q('certificate', (0,-.168,.56),(.19,.018,.23),PAPER,'chest')
        q('certificate brass backing',(0,-.151,.56),(.21,.022,.25),BRASS,'chest')
        label('B.A.',(0,-.182*h,.57*h),.065,BLACK,'chest')
        label('DIRECTOR',(0,-.182*h,.53*h),.027,BLACK,'chest')
    elif id=='old_man':
        # The story's key silhouette: bald crown, chalk marks and beard to the feet.
        s('bald scalp',(0,.01,.962),(.127,.105,.065),PALE,'head')
        for j in range(3):c('chalk mark',(-.056+j*.022,-.103,.965),(-.042+j*.022,-.11,.947),.0027,CHALK,'head',.0027)
        for j in range(25):
            x=(j-12)*.007
            z=.11+abs(x)*.8+(j%4)*.016
            c('green beard strand',(x,-.119,.799),(x*.48,-.11,z),.017 if j%3 else .022,MOSS_LIGHT if j%3==0 else MOSS,'head' if j%2 else 'chest',.002)
            s('beard curl',(x*.4,-.12,z+.04),(.018,.022,.048),MOSS_LIGHT if j%4==0 else MOSS,'chest',16)
        q('letter satchel',(.16,.065,.43),(.13,.09,.18),BLACK,'hips')
        for sign in [-1,1]:c('cloth seam',(sign*.09,-.119,.67),(sign*.12,-.11,.48),.0025,CHALK,'spine',.0025)
    else:
        # A continuous torn shroud rather than a stack of primitive body pieces.
        verts=[];faces=[];segments=32
        for row in range(10):
            z=.08+row*.075;radius=.27*(1-row/15)
            for j in range(segments):
                angle=j*math.tau/segments
                verts.append((math.cos(angle)*radius*h,math.sin(angle)*radius*.70*h,(z+(.04*math.sin(j*3.1) if row==0 else 0))*h))
        for row in range(9):
            for j in range(segments):faces.append((row*segments+j,row*segments+(j+1)%segments,(row+1)*segments+(j+1)%segments,(row+1)*segments+j))
        data=bpy.data.meshes.new('Ghost continuous shroud');data.from_pydata(verts,[],faces);data.update()
        obj=bpy.data.objects.new('Ghost / torn floating shroud',data);collection.objects.link(obj)
        for p in data.polygons:p.use_smooth=True
        attach(obj,'spine',GHOST)
        s('hood',(0,.025,.858),(.19,.14,.19),GHOST,'head')
        s('hood shadow',(0,-.112,.855),(.123,.025,.137),BLACK,'head')
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:part.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
    mesh=bpy.context.object;mesh.name=id+' · skinned character'
    for modifier in list(mesh.modifiers)[1:]:
        if modifier.type=='ARMATURE':mesh.modifiers.remove(modifier)
    mesh.shape_key_add(name='Basis',from_mix=False)
    for name in ['Blink','MouthOpen','BrowAngry','Smile']:
        key=mesh.shape_key_add(name=name,from_mix=False);key.value=0
        for vertex in key.data:
            x,y,z=vertex.co/h
            if name=='Blink' and y<-.124 and .844<z<.908 and abs(abs(x)-.057)<.034:vertex.co.z=(.876+(z-.876)*.08)*h
            elif name=='MouthOpen' and y<-.12 and .77<z<.805 and abs(x)<.045:vertex.co.z=(.79+(z-.79)*2.2)*h
            elif name=='BrowAngry' and y<-.11 and .906<z<.932:vertex.co.z+=(abs(x)-.055)*.4*h
            elif name=='Smile' and y<-.12 and .77<z<.80:vertex.co.z+=abs(x)*.17*h
    animate(id)
    for key in mesh.data.shape_keys.key_blocks:key.value=0
    bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
    links=[]
    for material in mesh.data.materials:
        for link in list(material.node_tree.links):
            if link.to_socket.name=='Normal':links.append((material.node_tree,link.from_socket,link.to_socket));material.node_tree.links.remove(link)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(id+'.glb')),use_selection=True,export_format='GLB',export_apply=False,
        export_animation_mode='NLA_TRACKS',export_animations=True,export_force_sampling=True,export_frame_range=False,
        export_skins=True,export_morph=True,export_meshopt_compression_enable=True)
    for tree,a,b in links:tree.links.new(a,b)
    for key in mesh.data.shape_keys.key_blocks:key.value=0
    manifest[id]={'bones':len(rig.data.bones),'vertices':len(mesh.data.vertices),'clips':CLIPS,'morph_targets':['Blink','MouthOpen','BrowAngry','Smile']}
    rig.hide_render=True;rig.hide_set(True)
    print('NEW CHARACTER',id,flush=True)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source/bureau-world.blend'))
