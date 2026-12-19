"""Distinct period staff, visitors and two folklore spirits, sharing the established animation rig."""
import bpy,math,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
source=(ROOT/'scripts/rig_cast.py').read_text(encoding='utf-8')
exec(compile(source[:source.index('report={}')],str(ROOT/'scripts/rig_cast.py'),'exec'))
collection.name='CAST · neighbourhood and Bengali folklore'
OUT=ROOT/'public/assets/cast';manifest=json.loads((OUT/'manifest.json').read_text())
SPECTRAL=mat('folklore pale jade',(.31,.52,.40),.92)
MINT=mat('folklore river mist',(.20,.40,.36),.95)
THREAD=mat('sacred thread ivory',(.83,.80,.61),.96)
FISH=mat('Mechho fish silver',(.36,.55,.56),.60,.15)
WICKER=mat('Mechho bamboo basket',(.31,.24,.10),.92)
configs=[('tea_seller',1.98,IVORY),('peon',2.05,GREEN),('visitor',1.92,IVORY),('clerk',2.04,BLUE),('archivist',2.10,IVORY),('archive_assistant',1.94,IVORY),('brahmadaitya',2.85,IVORY),('mecho_bhoot',2.38,IVORY)]
terrace_only='--terrace' in sys.argv
if terrace_only:
    collection.name='Terrace staff · Nalin (31) and Charu (29)'
    configs=[('nalin',2.10,mat('Nalin petrol silk',(.035,.19,.21))),('charu',2.06,mat('Charu mulberry silk',(.35,.036,.09)))]
for id,h,coat in configs:
    parts=[];make_rig(id,h)
    spectral=id in ['brahmadaitya','mecho_bhoot'];female=id in ['visitor','archive_assistant','charu']
    skin=SPECTRAL if id=='brahmadaitya' else MINT if spectral else PALE if female else SKIN
    def s(name,p,k,m,b='head',seg=20):return sphere(id+' / '+name,tuple(v*h for v in p),tuple(v*h for v in k),m,b,seg)
    def c(name,a,b,r,m,bone='chest',r2=None):return tube(id+' / '+name,tuple(v*h for v in a),tuple(v*h for v in b),r*h,m,bone,None if r2 is None else r2*h)
    def q(name,p,k,m,b='chest'):return box(id+' / '+name,tuple(v*h for v in p),tuple(v*h for v in k),m,b)
    width=.185 if id in ['tea_seller','brahmadaitya'] else .15
    s('continuous kurta',(0,.01,.60),(width,.125,.20),skin if spectral else coat,'spine',28)
    s('shoulder cloth',(0,.01,.71),(width*1.1,.116,.07),skin if spectral else coat,'chest')
    if id=='brahmadaitya':s('gentle pot belly',(0,-.055,.54),(.18,.14,.15),skin,'spine')
    s('expressive head',(0,-.005,.85),(.118 if terrace_only else .13,.115,.145),skin,'head',28)
    s('nose',(0,-.131,.843),(.022,.029,.031) if terrace_only else (.03,.05,.042),skin)
    if terrace_only:
        s('jaw',(0,-.052,.786),(.087,.076,.064),skin)
        s('lip',(0,-.135,.782),(.031,.012,.009),RED)
        for sign in [-1,1]:
            if id=='nalin':
                s('trim moustache',(sign*.026,-.14,.807),(.032,.012,.011),BLACK)
                s('swept hair',(sign*.098,.012,.917),(.029,.074,.073),BLACK)
            else:
                s('temple curl',(sign*.108,.003,.91),(.024,.069,.089),BLACK)
                c('drop earring',(sign*.145,-.02,.823),(sign*.145,-.02,.785),.005,BRASS,'head')
                s('pendant pearl',(sign*.145,-.02,.78),(.010,.010,.014),WHITE)
    for side,sign in [('L',-1),('R',1)]:
        s('ear '+side,(sign*.13,-.01,.845),(.035,.026,.052),skin)
        s('cheek '+side,(sign*.07,-.092,.805),(.053,.043,.05),skin)
        s('eye ivory '+side,(sign*.052,-.115,.871),(.032,.017,.032),WHITE)
        s('pupil '+side,(sign*.052,-.131,.871),(.012,.008,.018),EYE)
        s('eye glint '+side,(sign*.049,-.138,.883),(.004,.004,.005),WHITE,seg=12)
        s('eyebrow '+side,(sign*.052,-.115,.916),(.038,.013,.009),IVORY if id=='archivist' else BLACK)
        s('upper sleeve '+side,(sign*.177,0,.639),(.058,.057,.096),skin if spectral else coat,'arm.'+side)
        s('elbow '+side,(sign*.207,-.015,.54),(.04,.04,.04),skin,'forearm.'+side)
        c('forearm '+side,(sign*.208,-.015,.54),(sign*.229,-.06,.41),.035,skin,'forearm.'+side,.028)
        s('palm '+side,(sign*.233,-.062,.384),(.037,.028,.047),skin,'hand.'+side)
        for j in range(4):c('finger '+side+str(j),(sign*(.21+j*.015),-.073,.37),(sign*(.21+j*.015),-.081,.326),.0075,skin,'finger'+str(j)+'.'+side,.005)
        c('thumb '+side,(sign*.205,-.065,.4),(sign*.185,-.09,.355),.010,skin,'thumb.'+side,.007)
        s('dhoti fold '+side,(sign*.08,0,.32),(.078,.09,.12),IVORY,'thigh.'+side)
        s('knee '+side,(sign*.085,-.015,.23),(.045,.048,.05),skin,'shin.'+side)
        c('shin '+side,(sign*.085,-.015,.23),(sign*.09,0,.06),.028,skin,'shin.'+side,.021)
        s('sandal '+side,(sign*.09,-.04,.035),(.048,.085,.032),WICKER if id=='brahmadaitya' else BLACK,'foot.'+side)
        q('sandal strap '+side,(sign*.09,-.07,.06),(.08,.026,.018),BRASS if id=='brahmadaitya' else BLACK,'foot.'+side)
    s('mouth',(0,-.118,.787),(.033,.013,.007),EYE)
    if female:
        # Continuous sari skirt, pleats, shoulder drape and border; no interchangeable male silhouette.
        verts=[];faces=[];segments=24
        for row,(z,radius) in enumerate([(.10,.135),(.30,.15),(.47,.13)]):
            for j in range(segments):
                angle=j*math.tau/segments;fold=1+.025*math.sin(j*3)
                verts.append((math.cos(angle)*radius*h,math.sin(angle)*radius*.75*h*fold,z*h))
        for row in range(2):
            for j in range(segments):faces.append((row*segments+j,row*segments+(j+1)%segments,(row+1)*segments+(j+1)%segments,(row+1)*segments+j))
        mesh=bpy.data.meshes.new('Sari continuous cloth');mesh.from_pydata(verts,[],faces);mesh.update()
        obj=bpy.data.objects.new(id+' sari',mesh);collection.objects.link(obj);attach(obj,'hips',IVORY)
        border=RED if id in ['visitor','charu'] else GREEN
        for j in range(6):c('sari front pleat',(-.065+j*.024,-.112,.46),(-.07+j*.025,-.11,.12),.007,border,'hips',.005)
        c('sari shoulder border',(-.11,-.12,.75),(.12,-.137,.47),.020,border,'chest',.017)
        s('hair crown',(0,.006,.95),(.122,.103,.06),BLACK)
        s('hair bun',(0,.10,.86),(.067,.06,.065),BLACK)
        s('forehead bindi',(0,-.116,.923),(.007,.007,.009),RED)
        for sign in [-1,1]:s('gold ear stud',(sign*.145,-.02,.82),(.012,.012,.014),BRASS)
    elif id=='brahmadaitya':
        s('bald learned crown',(0,.015,.956),(.114,.10,.054),skin)
        s('traditional topknot',(0,.068,.991),(.045,.045,.045),BLACK)
        for sign in [-1,1]:s('silver moustache',(sign*.027,-.137,.805),(.035,.015,.016),IVORY)
        for offset in [0,.006]:c('sacred thread',(-.10,-.12,.74),(.13,-.145,.48+offset),.004,THREAD,'chest',.004)
        c('thread back',(-.10,.11,.74),(.13,.12,.48),.004,THREAD,'spine',.004)
        for j in range(4):c('dhoti gathered pleat',(-.04+j*.026,-.105,.46),(-.04+j*.026,-.11,.25),.008,THREAD,'hips',.005)
    else:
        if id in ['archivist','tea_seller']:
            for sign in [-1,1]:s('curled moustache',(sign*.03,-.135,.805),(.038,.018,.015),IVORY if id=='archivist' else BLACK)
        if id!='archivist':s('hair cap',(0,.01,.966),(.12,.105,.05),BLACK)
        else:
            for sign in [-1,1]:s('silver side hair',(sign*.114,.0,.90),(.022,.08,.07),IVORY)
        if id in ['archivist','clerk']:
            for sign in [-1,1]:ring(id+' spectacles',(sign*.052*h,-.14*h,.87*h),.041*h,BRASS,'head')
            c('spectacle bridge',(-.012,-.143,.87),(.012,-.143,.87),.004,BRASS,'head',.004)
        if id=='peon':
            s('office cap',(0,.01,.984),(.13,.10,.039),GREEN)
            c('satchel strap',(-.12,-.12,.73),(.14,-.13,.45),.012,BLACK,'chest',.012)
            q('dispatch satchel',(.15,.04,.42),(.14,.10,.19),WICKER,'hips')
        if id=='tea_seller':
            q('tea stained apron',(0,-.122,.52),(.25,.024,.27),PAPER,'spine')
            q('burgundy tea towel',(-.12,-.12,.70),(.06,.035,.22),RED)
        if id=='clerk':q('under-arm file',(-.16,-.07,.55),(.10,.17,.25),PAPER,'spine')
        if id=='mecho_bhoot':
            for j in range(9):c('wild river hair',(-.11+j*.026,.01,.96),(-.13+j*.031,-.03,1.04+math.sin(j)*.025),.014,BLACK,'head',.003)
            q('bamboo fish basket',(.14,-.105,.47),(.18,.14,.13),WICKER,'spine')
            for j in range(6):q('basket woven strip',(.062+j*.031,-.18,.47),(.008,.012,.14),IVORY,'spine')
            for j in range(2):
                s('silver river fish',(.10+j*.07,-.11,.55),(.045,.035,.074),FISH,'spine')
                s('fish eye',(.10+j*.07,-.144,.57),(.006,.004,.006),EYE,'spine',12)
                c('fish fork tail',(.10+j*.07,-.11,.49),(.07+j*.07,-.11,.46),.013,FISH,'spine',.004)
    bpy.ops.object.select_all(action='DESELECT')
    # Tag entire anatomical parts before joining. Coordinate cut-offs used to leave
    # the loose top and bottom of the eye behind when a blink closed the middle.
    for part in parts:
        part.select_set(True)
        label=part.name.split(' / ')[-1]
        region=next((key for key,names in {
            'lids':('eye ivory','pupil','eye glint'),
            'brows':('eyebrow',),
            'lips':('mouth','lip')
        }.items() if label.startswith(names)),None)
        if region:
            mask=part.vertex_groups.new(name='face_mask_'+region)
            mask.add(list(range(len(part.data.vertices))),1.0,'REPLACE')
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();mesh=bpy.context.object;mesh.name=id+' skinned character'
    for modifier in list(mesh.modifiers)[1:]:
        if modifier.type=='ARMATURE':mesh.modifiers.remove(modifier)
    mesh.shape_key_add(name='Basis',from_mix=False)
    for name,region in [('Blink','lids'),('MouthOpen','lips'),('BrowAngry','brows'),('Smile','lips')]:
        key=mesh.shape_key_add(name=name,from_mix=False)
        mask=mesh.vertex_groups['face_mask_'+region]
        for point in mesh.data.vertices:
            if not any(g.group==mask.index for g in point.groups):continue
            vertex=key.data[point.index]
            x,y,z=vertex.co/h
            if name=='Blink':
                vertex.co.z=(.871+(z-.871)*.065)*h
                vertex.co.y+=.011*h
            if name=='MouthOpen':vertex.co.z=(.787+(z-.787)*2.0)*h
            if name=='BrowAngry':vertex.co.z+=(abs(x)-.05)*.3*h
            if name=='Smile':vertex.co.z+=abs(x)*.24*h
    for region in ('lids','brows','lips'):
        mesh.vertex_groups.remove(mesh.vertex_groups['face_mask_'+region])
    animate(id)
    for key in mesh.data.shape_keys.key_blocks:key.value=0
    links=[]
    for material in mesh.data.materials:
        for link in list(material.node_tree.links):
            if link.to_socket.name=='Normal':links.append((material.node_tree,link.from_socket,link.to_socket));material.node_tree.links.remove(link)
    bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
    bpy.ops.export_scene.gltf(filepath=str(OUT/(id+'.glb')),use_selection=True,export_format='GLB',export_animation_mode='NLA_TRACKS',export_animations=True,export_force_sampling=True,export_frame_range=False,export_skins=True,export_morph=True,export_meshopt_compression_enable=True)
    for tree,a,b in links:tree.links.new(a,b)
    for key in mesh.data.shape_keys.key_blocks:key.value=0
    manifest[id]={'bones':len(rig.data.bones),'vertices':len(mesh.data.vertices),'clips':CLIPS,'model_height':h,'morph_targets':['Blink','MouthOpen','BrowAngry','Smile']}
    if terrace_only:manifest[id]['age']=31 if id=='nalin' else 29
    rig.hide_render=True;rig.hide_set(True)
    print('LIVING_CHARACTER',id,flush=True)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art-source'/('terrace-staff.blend' if terrace_only else 'neighbourhood-cast.blend')))
