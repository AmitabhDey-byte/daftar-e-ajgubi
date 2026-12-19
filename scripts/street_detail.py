"""Street dressing layer for build_neighbourhood.py, in Blender XY metres."""
# Randomly worn granite blocks, built by palette in batches rather than per-object bevels.
slate=[material('Tramway granite '+str(i),(v*.93,v,v*1.05)) for i,v in enumerate([.069,.085,.094,.108,.123])]
rand=random.Random(1926)
groups=[([],[]) for _ in slate]
for row in range(25):
    y=-11.22+row*.263
    x=-21+rand.random()*.28
    while x<21:
        w=rand.uniform(.428,.69)
        verts,faces=rand.choice(groups)
        start=len(verts);z=rand.uniform(-.049,-.037)
        for b,h in [(.004,-.061),(.018,z)]:
            for u,v in [(b,.009+b),(w-b,.009+b),(w-b,.253-b),(b,.253-b)]:
                verts.append((x+u+rand.uniform(-.004,.004),y+v,h))
        faces.append(tuple(start+k for k in (4,5,6,7)))
        for k in range(4):
            j=(k+1)%4
            faces.append((start+k,start+j,start+j+4,start+k+4))
        x+=w
for mat,(verts,faces) in zip(slate,groups):mesh_object('Worn hand-set granite',verts,faces,(0,0,0),mat,root)
for y in [-7.2,-8.7]:
    box('Rail groove',(0,y,-.036),(42,.12,.01),iron,root,0)
    box('Polished tram rail',(0,y-.042,-.023),(42,.034,.014),stone,root,0)
    for x in range(-20,21):
        box('Tram plate',(x,y,-.027),(.105,.21,.02),iron,root,0)
        for s in [-1,1]:box('Tram dog spike',(x,y+s*.094,-.011),(.036,.038,.016),edge,root,0)
for x in [-16,-7,2.3,11]:
    rod('Calcutta municipal drain',(x,-6,-.062),(x,-6,-.009),.397,iron,root)
    ring('Cast drain surround',(x,-6,-.002),.38,stone,thick=.021)
    ring('Stamped lid',(x,-6,-.002),.20,edge,thick=.012)
    for j in range(12):
        a=j*math.tau/12
        obj=box('Drain tread',(x+math.cos(a)*.289,-6+math.sin(a)*.289,.002),(.096,.033,.013),stone,root,0)
        obj.rotation_euler.z=a
for y in [-4.84,-11.25]:
    for x in range(-20,21,5):
        box('Stormwater channel',(x,y,-.023),(.85,.31,.022),iron,root,0)
        for i in range(9):box('Grating',(x-.36+i*.09,y,-.008),(.033,.3,.022),stone,root,0)
    for x in range(-20,21):
        box('Curb joint',(x,y+(.23 if y>-6 else -.23),.091),(.019,.26,.006),stone,root,0)
for i in range(176):
    x=rand.uniform(-20,20);y=rand.choice([-5,-10.99])+rand.gauss(0,.29)
    if y>-4.77 or y<-11.31:continue
    obj=mesh_object('Windblown leaf',[(-.088,0,.009),(0,-.04,0),(.108,0,.015),(0,.043,.009),(0,0,.025)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],(x,y,-.03),rand.choice([ochre,leaf,clay]),root)
    obj.rotation_euler.z=rand.uniform(0,6.28)
# The fronts of the shops are local -Y. The opposite row turns to face the tram.
for row in (0,1):
    for i,x in enumerate(range(-16,17,8)):
        g=empty('Joinery',root,(x,-16.2 if row else 15,0));g.rotation_euler.z=row*math.pi
        def timber(at,size,mat=wood,b=0):return box('Hand-built joinery',at,size,mat,g,b)
        timber((0,-1.12,1.43),(1.96,.16,2.85),iron)
        for s in [-1,1]:
            timber((.447*s,-1.22,1.12),(.85,.085,2.22),wood,.014)
            for z in [.47,1.44]:
                timber((.447*s,-1.28,z),(.67,.065,.72 if z<1 else 1.06),edge,.015)
                timber((.447*s,-1.32,z),(.55,.05,.60 if z<1 else .94),green if i%2 else wood,.01)
            timber((s*.094,-1.366,1.03),(.061,.069,.28),brass,.01)
            timber((s*.974,-1.22,1.42),(.114,.23,2.91),cream)
            timber((s*.99,-1.27,.17),(.24,.29,.34),stone)
            for h in [.55,2.63,3.93,5.73]:
                timber((s*2.142,-1.24,h),(1.68,.33,.113),plaster)
            for h in [1.53,4.73]:
                for j in range(5):timber((s*2.142-.52+j*.26,-1.34,h),(.026,.026,1.86),iron)
            # Bent gaslight brackets and glazed lanterns.
            rod('Gaslight bracket',(s*1.24,-1.1,2.49),(s*1.24,-1.73,2.49),.023,iron,g)
            timber((s*1.24,-1.66,2.22),(.18,.18,.36),paper,.009)
            for h in [2.03,2.43]:timber((s*1.24,-1.66,h),(.24,.24,.07),iron)
            for k in [-1,1]:timber((s*1.24+.093*k,-1.759,2.22),(.025,.025,.4),brass)
        timber((0,-1.23,2.54),(1.74,.06,.53),ochre)
        for j in range(9):
            a=j*math.pi/8
            rod('Fanlight spokes',(0,-1.3,2.27),(.88*math.cos(a),-1.3,2.27+.56*math.sin(a)),.021,wood,g)
        timber((0,-1.31,2.28),(1.98,.19,.09),brass)
        timber((0,-1.49,.077),(2.19,.85,.13),stone,.016)
        timber((0,-1.15,4.75),(1.32,.2,1.75),green)
        for j in range(9):timber((0,-1.29,4.1+j*.161),(1.25,.079,.055),wood)
        for j in range(15):
            timber((-3.34+j*.477,-1.22,6.19),(.19,.35,.26),cream)
            timber((-3.34+j*.477,-2.306,2.99),(.47,.07,.224),burgundy if (j//2)%2 else paper)
        for j in range(13):
            for s in [-1,1]:
                obj=timber((-3.073+j*.51,-2.167,3.84),(.032,.026,.578),iron)
                obj.rotation_euler.y=s*.84
        rod('Copper downspout',(3.28,-1.35,.13),(3.28,-1.35,6.3),.058,green,g)
        for h in [.3,1.8,3.05,5.8]:timber((3.28,-1.35,h),(.18,.16,.075),brass)
# Hanging root tassels, gnarled buttresses and a two-tone leafy canopy.
for x,y in [(-13,1),(14,7)]:
    for j in range(10):
        a=j*math.tau/10
        rod('Root buttress',(x+.87*math.cos(a),y+.87*math.sin(a),-.1),(x+.19*math.cos(a),y+.19*math.sin(a),rand.uniform(1.2,3.2)),.127,wood,root)
    for j in range(6):
        a=j*math.tau/6
        cx=x+math.cos(a)*2.8;cy=y+math.sin(a)*2.4;cz=5.6+j%2
        for k in range(5):
            rod('Aerial banyan root',(cx+rand.uniform(-.74,.74),cy,cz),(cx+rand.uniform(-.45,.45),cy+.1,cz-rand.uniform(1.6,3.4)),.019,wood,root)
        for k in range(96):
            t=rand.random()*math.tau;v=rand.uniform(-1.3,.5)
            obj=mesh_object('Drooping banyan leaf',[(-.18,0,.03),(0,-.13,0),(.21,0,-.16),(0,.13,0),(0,0,.066)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],(cx+math.cos(t)*2.02*math.cos(v),cy+math.sin(t)*1.71*math.cos(v),cz+.925*math.sin(v)),green if k%3 else leaf,root)
            obj.rotation_euler.z=t
