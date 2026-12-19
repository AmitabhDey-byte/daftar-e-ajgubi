"""Build the Bureau's reusable 3D sets and cast with Blender's local Python API."""
import bpy
import math
import os
import random
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "assets", "3d")
BLEND = os.path.join(ROOT, "art-source", "bureau-world.blend")
random.seed(1924)
os.makedirs(OUT, exist_ok=True)
os.makedirs(os.path.dirname(BLEND), exist_ok=True)

for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
for coll in list(bpy.data.collections):
    if coll.name != "Collection":
        bpy.data.collections.remove(coll)

MATS = {}
def mat(name, color, rough=0.72, metal=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    MATS[name] = m
    return m

PLASTER = mat("limewash · old ivory", (0.52, 0.39, 0.25))
PLASTER_LIGHT = mat("limewash · sun worn", (0.70, 0.57, 0.38))
PLASTER_DARK = mat("damp ochre shadow", (0.27, 0.20, 0.14))
WOOD = mat("teak · hand rubbed", (0.20, 0.095, 0.042))
WOOD_LIGHT = mat("old teak edge", (0.40, 0.22, 0.085))
WOOD_DARK = mat("blackened timber", (0.095, 0.055, 0.031))
BRASS = mat("tarnished brass", (0.55, 0.34, 0.10), 0.3, 0.72)
IRON = mat("forged iron", (0.09, 0.10, 0.095), 0.35, 0.65)
GLASS = mat("smoky bottle glass", (0.18, 0.31, 0.25), 0.18, 0.22)
PAPER = mat("aged paper", (0.77, 0.66, 0.46))
PAPER_DARK = mat("ledger ink", (0.19, 0.11, 0.07))
RUG = mat("faded madder", (0.36, 0.12, 0.075))
BLUE = mat("ink blue wool", (0.095, 0.15, 0.22))
GREEN = mat("bottle green waistcoat", (0.12, 0.23, 0.15))
CREAM = mat("muslin", (0.76, 0.65, 0.46))
SKIN = mat("warm brown skin", (0.47, 0.27, 0.15))
SKIN_LIGHT = mat("face · amber umber", (0.60, 0.37, 0.22))
FEATHER = mat("crow feather · blue black", (0.035, 0.055, 0.075), 0.48)
FEATHER_HI = mat("feather sheen", (0.11, 0.16, 0.20), 0.38)
FUR = mat("ginger cat fur", (0.58, 0.30, 0.12))
FUR_LIGHT = mat("cream muzzle", (0.82, 0.68, 0.45))
EYE = mat("dark glass eyes", (0.025, 0.018, 0.012), 0.12)
LAMP = mat("warm opal lamp", (0.95, 0.63, 0.22), 0.24, 0.1)
SLATE = mat("old blue slate", (0.12, 0.20, 0.22))
TILE = mat("terracotta tile", (0.32, 0.16, 0.10))
STONE = mat("worn grey stone", (0.25, 0.23, 0.19))

COLL = None
def link(obj):
    if COLL:
        for c in list(obj.users_collection):
            if c != COLL:
                c.objects.unlink(obj)
        if COLL not in obj.users_collection:
            COLL.objects.link(obj)
    return obj

def empty(name, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    o.empty_display_type = "PLAIN_AXES"
    o.location = loc
    (COLL or bpy.context.scene.collection).objects.link(o)
    return o

def parent(o, p):
    o.parent = p
    o.matrix_parent_inverse = p.matrix_world.inverted()
    return o

def cube(name, loc, size, material, bevel=0.035):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        o.data.materials.append(material)
    if bevel:
        b = o.modifiers.new("softened by years of handling", "BEVEL")
        b.width = bevel
        b.segments = 2
        o.modifiers.new("weighted light on worn edges", "WEIGHTED_NORMAL")
    return link(o)

def ball(name, loc, scale, material, seg=16, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    if material:
        o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    return link(o)

def cyl(name, a, b, radius, material, vertices=12, radius2=None):
    a, b = Vector(a), Vector(b)
    direction = b - a
    middle = (a + b) * 0.5
    if radius2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=direction.length, location=middle)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius, radius2=radius2, depth=direction.length, location=middle)
    o = bpy.context.object
    o.name = name
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = direction.to_track_quat("Z", "Y")
    if material:
        o.data.materials.append(material)
    if vertices > 20:
        for p in o.data.polygons:
            p.use_smooth = True
    return link(o)

def torus(name, loc, major, minor, material, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=8, major_radius=major, minor_radius=minor, location=loc, rotation=rotation)
    o = bpy.context.object
    o.name = name
    if material:
        o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    return link(o)

def pipe(name, points, radius, material):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = 2
    cu.bevel_depth = radius
    cu.bevel_resolution = 2
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, xyz in zip(sp.points, points):
        p.co = (*xyz, 1)
    ob = bpy.data.objects.new(name, cu)
    (COLL or bpy.context.scene.collection).objects.link(ob)
    if material:
        cu.materials.append(material)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.convert(target="MESH")
    return link(bpy.context.object)

def frame(name, x, y, z, w, h):
    cube(name + " · dark frame", (x, y, z), (w, 0.14, h), WOOD_DARK, 0.035)
    cube(name + " · gilt lip", (x, y - 0.082, z), (w - .12, .025, h - .12), BRASS, 0.02)
    cube(name + " · paper field", (x, y - .105, z), (w - .20, .025, h - .20), PAPER, 0.01)
    for i in range(3):
        cube(name + " · ink line", (x, y - .125, z + (i - 1) * .14), (w * .48, .012, .012), PAPER_DARK, 0.003)

def books(name, x, y, z, count=4):
    colors = [WOOD_DARK, RUG, SLATE, GREEN, WOOD_LIGHT]
    for i in range(count):
        w = .30 + random.random() * .18
        h = .08 + random.random() * .05
        cube(f"{name} · volume {i+1}", (x, y, z + i * .11), (w, .38, h), colors[i % len(colors)], .018)
        cube(f"{name} · gilt spine", (x, y - .197, z + i * .11), (w * .84, .014, .012), BRASS, .004)

def add_arch(cx, y, z, radius, material, thick=.08):
    # Three-segment imposts and a faceted half-round arch, deliberately modeled as masonry.
    cyl("arch jamb", (cx - radius, y, 0), (cx - radius, y, z), thick, material, 8)
    cyl("arch jamb", (cx + radius, y, 0), (cx + radius, y, z), thick, material, 8)
    pts = []
    for i in range(17):
        t = math.pi - math.pi * i / 16
        pts.append((cx + math.cos(t) * radius, y, z + math.sin(t) * radius))
    pipe("worn stone arch", pts, thick, material)

def stage_base(wallmat=PLASTER, floor=WOOD):
    cube("raised room floor", (0, .1, -.19), (12, 8.3, .38), floor, .08)
    cube("back wall", (0, 4.0, 3.05), (12, .42, 6.1), wallmat, .04)
    cube("left return wall", (-5.95, .6, 3.0), (.32, 6.8, 6.0), wallmat, .04)
    cube("right return wall", (5.95, .6, 3.0), (.32, 6.8, 6.0), wallmat, .04)
    cube("upper cornice", (0, 3.68, 5.82), (12, .34, .28), WOOD_DARK, .035)
    cube("brass cornice bead", (0, 3.48, 5.68), (12, .06, .055), BRASS, .018)
    cube("dark skirting", (0, 3.72, .2), (11.9, .16, .30), WOOD_DARK, .025)
    for x in (-5.25, -2.62, 0, 2.62, 5.25):
        cube("moulded pilaster", (x, 3.72, 3.12), (.19, .18, 5.0), PLASTER_LIGHT, .025)
        cube("pilaster capital", (x, 3.63, 5.55), (.38, .27, .22), BRASS, .025)
    # Alternating planks and hairline gaps give the floor a tactile direction.
    for y in (-3.5, -2.7, -1.9, -1.1, -.3, .5, 1.3, 2.1, 2.9, 3.5):
        pipe("floor board seam", [(-5.8, y, .014), (5.8, y, .014)], .009, WOOD_DARK)

def window(name, x, z=3.3, width=1.55, height=1.9):
    cube(name + " · casing", (x, 3.71, z), (width + .18, .20, height + .18), WOOD_DARK, .035)
    cube(name + " · deep reveal", (x, 3.57, z), (width, .08, height), SLATE, .015)
    cube(name + " · warm glass", (x, 3.515, z), (width - .12, .025, height - .12), GLASS, .01)
    cube(name + " · mullion", (x, 3.49, z), (.055, .035, height - .1), WOOD_LIGHT, .01)
    cube(name + " · crossbar", (x, 3.48, z), (width - .1, .04, .055), WOOD_LIGHT, .01)

def room_door(name, x, y=3.48, z=1.42, width=1.12, height=2.72, swing=False):
    root = empty("interactive-door" if swing else name + " · door group", (x - width/2, y, 0))
    cube(name + " · dark surround", (x, y + .08, z), (width + .22, .18, height + .2), WOOD_DARK, .025)
    door = cube(name + " · six panel door", (x, y - .04, z), (width, .12, height), WOOD, .02)
    # Four inset panels and a small tarnished knob.
    for dz in (z - .53, z + .53):
        for dx in (-.23, .23):
            cube(name + " · recessed panel", (x + dx, y - .115, dz), (.34, .024, .72), WOOD_LIGHT, .018)
            cube(name + " · inset", (x + dx, y - .132, dz), (.25, .012, .61), WOOD, .012)
    ball(name + " · brass knob", (x + width*.36, y - .18, z), (.075,.055,.075), BRASS, 12, 8)
    if swing:
        # Move door leaf about its left hinge using a named root for the React viewer.
        door.parent = root
        door.matrix_parent_inverse = root.matrix_world.inverted()
        for obj in list(COLL.objects):
            if obj.name.startswith(name + " · recessed") or obj.name.startswith(name + " · inset") or name + " · brass knob" in obj.name:
                if abs(obj.location.x - x) < width/2 + .06 and obj.location.y < y and z - height/2 < obj.location.z < z + height/2:
                    obj.parent = root
                    obj.matrix_parent_inverse = root.matrix_world.inverted()
    return root

def clock(x, y, z):
    cyl("clock body", (x,y,z), (x,y-.15,z), .46, WOOD_DARK, 32)
    cyl("clock brass rim", (x,y-.11,z), (x,y-.17,z), .38, BRASS, 32)
    cyl("clock ivory face", (x,y-.18,z), (x,y-.205,z), .32, PAPER, 32)
    pipe("clock hand", [(x,y-.23,z), (x+.10,y-.23,z+.18)], .018, PAPER_DARK)
    pipe("clock minute hand", [(x,y-.235,z), (x-.18,y-.235,z+.05)], .013, PAPER_DARK)

def fan(x, y, z):
    root = empty("ceiling-fan", (x,y,z))
    cyl("fan spindle", (x,y,z), (x,y,z-.24), .09, BRASS, 16)
    ball("fan hub", (x,y,z-.28), (.16,.16,.12), WOOD_DARK)
    for a in range(4):
        t = a*math.pi/2
        bx, by = x+math.cos(t)*.66, y+math.sin(t)*.66
        blade = cube("fan blade", (bx,by,z-.31), (.95,.18,.035), WOOD_LIGHT, .055)
        blade.rotation_euler[2] = t
        blade.parent = root
        blade.matrix_parent_inverse = root.matrix_world.inverted()
    return root

def hanging_lamp(x, y, z=5.4):
    pipe("lamp chain", [(x,y,z),(x,y,z-.5)], .025, IRON)
    ball("opal globe", (x,y,z-.66), (.24,.24,.28), LAMP)
    torus("brass lamp collar", (x,y,z-.45), .19,.035,BRASS)

def desk(name, x, y, z=.95, w=2.3, d=1.0):
    cube(name+" · apron", (x,y,z-.2), (w,d*.82,.38), WOOD_DARK,.04)
    cube(name+" · slab", (x,y,z), (w+.16,d+.14,.15), WOOD_LIGHT,.05)
    for sx in (-1,1):
        for sy in (-1,1):
            cube(name+" · turned leg", (x+sx*(w/2-.15),y+sy*(d/2-.12),z-.55),(.18,.18,1.02),WOOD,.035)
    for sx in (-1,1):
        cube(name+" · drawer front", (x+sx*w*.26,y-d*.43,z-.08),(.62,.045,.21),WOOD,.018)
        ball(name+" · drawer pull", (x+sx*w*.26,y-d*.48,z-.08),(.045,.035,.045),BRASS,10,6)

def office_chair(name,x,y,z=.5):
    cyl(name+" · stem",(x,y,z),(x,y,z+.65),.075,IRON,12)
    ball(name+" · seat",(x,y,z+.70),(.42,.39,.12),WOOD_DARK)
    cube(name+" · back",(x,y+.29,z+1.12),(.75,.15,.88),WOOD,.07)
    cube(name+" · upholstery",(x,y+.205,z+1.12),(.58,.035,.66),RUG,.055)
    for a in range(5):
        t=a*math.tau/5
        cyl(name+" · splayed foot",(x,y,z+.12),(x+math.cos(t)*.34,y+math.sin(t)*.34,z+.04),.038,IRON,8)

def paper_stack(name,x,y,z,n=6):
    for i in range(n):
        o=cube(name+f" · sheet {i+1}",(x+random.uniform(-.05,.05),y+random.uniform(-.05,.05),z+i*.035),(.72,.54,.024),PAPER,.006)
        o.rotation_euler[2]=random.uniform(-.07,.07)
        if i%2==0:
            cube(name+" · ink rule",(o.location.x,y-.12,z+i*.035+.014),(.28,.009,.004),PAPER_DARK,.001)

def telephone(x,y,z):
    cube("black telephone · body",(x,y,z),(.52,.39,.18),WOOD_DARK,.07)
    cyl("telephone dial",(x,y-.055,z+.13),(x,y-.07,z+.18),.16,BRASS,24)
    torus("telephone dial ring",(x,y-.08,z+.20),.11,.016,WOOD_DARK)
    cyl("telephone mouthpiece",(x-.24,y,z+.27),(x-.28,y,z+.67),.075,WOOD_DARK,16)
    cyl("receiver",(x+.24,y,z+.25),(x+.24,y,z+.61),.06,WOOD_DARK,16)
    pipe("telephone cord",[(x+.24,y,z+.60),(x+.40,y,z+.55),(x+.40,y,z+.20),(x+.24,y,z+.16)],.018,IRON)

def abacus(x,y,z):
    cube("abacus dark frame",(x,y,z),(.9,.43,.13),WOOD_DARK,.03)
    for j in range(5):
        zz=z-.12+j*.065
        pipe("abacus wire",[(x-.37,y,zz),(x+.37,y,zz)],.012,BRASS)
        for i in range(5):
            bx=x-.29+i*.145
            ball("abacus bead",(bx,y,zz),(.045,.052,.04),WOOD_LIGHT,10,6)

def typewriter(x,y,z):
    cube("cast iron typewriter",(x,y,z),(.78,.50,.25),IRON,.055)
    cube("roller",(x,y+.22,z+.20),(.72,.13,.09),WOOD_DARK,.035)
    cube("paper in carriage",(x,y+.20,z+.53),(.54,.025,.53),PAPER,.006)
    for row in range(3):
        for col in range(7):
            ball("typewriter key",(x-.28+col*.093,y-.11+row*.10,z+.16),(.032,.032,.025),BRASS,8,5)
    cyl("typewriter carriage knob",(x-.42,y+.22,z+.20),(x-.50,y+.22,z+.20),.07,WOOD_LIGHT,12)
    cyl("typewriter carriage knob",(x+.42,y+.22,z+.20),(x+.50,y+.22,z+.20),.07,WOOD_LIGHT,12)

def kettle(x,y,z):
    ball("round tea kettle",(x,y,z+.28),(.38,.31,.27),IRON)
    torus("kettle lip",(x,y,z+.48),.13,.028,BRASS)
    cyl("kettle lid knob",(x,y,z+.47),(x,y,z+.56),.045,BRASS,12)
    pipe("kettle spout",[(x-.28,y,z+.32),(x-.49,y,z+.40),(x-.58,y,z+.55)],.07,IRON)
    torus("kettle handle",(x+.05,y,z+.57),.19,.035,WOOD_LIGHT,(math.pi/2,0,0))

def add_cat_model(rootname="actor-cat", x=0, y=-1.45, scale=1.0):
    root=empty(rootname)
    def s(n,p,k,m): return parent(ball(n,p,k,m),root)
    def c(n,a,b,r,m,nn=12,r2=None): return parent(cyl(n,a,b,r,m,nn,r2),root)
    s("cat · seated haunch",(0,0,.63*scale),(.48*scale,.50*scale,.58*scale),FUR)
    s("cat · chest ruff",(0,-.16*scale,1.08*scale),(.39*scale,.36*scale,.52*scale),FUR_LIGHT)
    s("cat · head",(0,-.17*scale,1.62*scale),(.45*scale,.37*scale,.43*scale),FUR)
    for side in (-1,1):
        c("cat · pointed ear",(side*.28*scale,-.16*scale,1.80*scale),(side*.39*scale,-.15*scale,2.26*scale),.19*scale,FUR,5,.008*scale)
        s("cat · ear inner",(side*.34*scale,-.355*scale,2.02*scale),(.09*scale,.025*scale,.18*scale),RUG)
        s("cat · eye",(side*.17*scale,-.51*scale,1.70*scale),(.11*scale,.05*scale,.075*scale),LAMP)
        s("cat · pupil",(side*.17*scale,-.56*scale,1.70*scale),(.025*scale,.018*scale,.068*scale),EYE)
        s("cat · hind paw",(side*.27*scale,-.14*scale,.13*scale),(.23*scale,.34*scale,.13*scale),FUR_LIGHT)
        s("cat · foreleg",(side*.23*scale,-.26*scale,.58*scale),(.15*scale,.19*scale,.51*scale),FUR)
        s("cat · forepaw",(side*.23*scale,-.34*scale,.12*scale),(.19*scale,.27*scale,.13*scale),FUR_LIGHT)
        for j in range(3):
            c("cat · whisker",(side*.15*scale,-.51*scale,1.47*scale-j*.025),(side*.55*scale,-.49*scale,1.49*scale-j*.09),.008*scale,FUR_LIGHT,6)
    s("cat · muzzle",(0,-.49*scale,1.48*scale),(.23*scale,.10*scale,.14*scale),FUR_LIGHT)
    s("cat · nose",(0,-.595*scale,1.53*scale),(.055*scale,.035*scale,.04*scale),RUG)
    # Upright curled tail, in five softly joined segments.
    tail=[(.34,.26,.50),(.55,.29,.82),(.62,.28,1.18),(.52,.25,1.48),(.67,.24,1.67),(.79,.24,1.53)]
    for a,b in zip(tail,tail[1:]): c("cat · curled tail",tuple(v*scale for v in a),tuple(v*scale for v in b),.105*scale,FUR,10)
    torus("cat · linen neckerchief",(0,-.13*scale,1.17*scale),.28*scale,.08*scale,CREAM,(math.pi/2,0,0))
    root.location=(x,y,0)
    return root

def add_crow(rootname="actor-kakkeshwar", x=0, y=-1.45):
    root=empty(rootname)
    def s(n,p,k,m): return parent(ball(n,p,k,m),root)
    def c(n,a,b,r,m,nn=12,r2=None): return parent(cyl(n,a,b,r,m,nn,r2),root)
    # Long-legged crow accountant, with slate coat, layered wings, and beak.
    s("crow · coat torso",(0,0,1.34),(.49,.34,.83),BLUE)
    s("crow · feather head",(0,-.02,2.15),(.43,.36,.47),FEATHER)
    for side in (-1,1):
        s("crow · wing shoulder",(side*.42,.02,1.53),(.21,.27,.61),FEATHER_HI)
        for j in range(5):
            feather=s("crow · layered flight feather",(side*(.40+j*.035),-.16,1.18-j*.105),(.10,.10,.31),FEATHER if j%2 else FEATHER_HI)
            feather.rotation_euler[1]=side*.28
        c("crow · shin",(side*.17,.01,.55),(side*.17,-.01,.13),.048,FEATHER,10)
        for toe in (-1,0,1):
            c("crow · talon",(side*.17,-.02,.13),(side*.17+toe*.12,-.20,.08),.028,BRASS,7,.005)
        s("crow · eye",(side*.20,-.342,2.22),(.085,.035,.09),LAMP)
        s("crow · pupil",(side*.20,-.375,2.22),(.035,.018,.05),EYE)
    c("crow · upper beak",(0,-.33,2.06),(0,-.90,1.99),.19,BRASS,8,.005)
    c("crow · lower beak",(0,-.31,1.96),(0,-.78,1.91),.11,WOOD_DARK,8,.004)
    # Round spectacles and bridge are a clear identity cue.
    for sx in (-.20,.20):
        tor=parent(torus("crow · spectacles",(sx,-.40,2.22),.13,.025,BRASS,(math.pi/2,0,0)),root)
    pipe("crow · spectacles bridge",[(-.07,-.41,2.22),(.07,-.41,2.22)],.025,BRASS)
    for i in range(5):
        s("crow · crest",(-.26+i*.13,0,2.53+random.random()*.12),(.10,.12,.30),FEATHER_HI)
    # tiny ledger and wooden abacus in one wing
    parent(cube("crow · ledger",(-.53,-.02,1.45),(.24,.16,.55),PAPER,.025),root)
    root.location=(x,y,0)
    return root

def add_human(kind, x=0, y=-1.45):
    root=empty("actor-"+kind)
    if kind=="hijibijbij":
        top=2.56; torso=GREEN; trouser=RUG; skin=SKIN_LIGHT; headz=2.27; width=.34
    elif kind=="udo":
        top=2.62; torso=BLUE; trouser=CREAM; skin=SKIN_LIGHT; headz=2.38; width=.25
    elif kind=="budho":
        top=2.28; torso=WOOD_LIGHT; trouser=CREAM; skin=SKIN; headz=1.94; width=.43
    else: # Nyara: stout clerk with red waistcoat and a prominent document.
        top=2.38; torso=RUG; trouser=SLATE; skin=SKIN_LIGHT; headz=2.02; width=.40
    def s(n,p,k,m): return parent(ball(n,p,k,m),root)
    def c(n,a,b,r,m,nn=12,r2=None): return parent(cyl(n,a,b,r,m,nn,r2),root)
    broad=kind in ("budho","nyara")
    s(kind+" · body",(0,0,(top+.74)/2),(width,.36 if broad else .29,(top-.74)/2),torso)
    if broad:
        s(kind+" · rounded belly",(0,-.12,1.13),(width*.90,.36,.46),CREAM if kind=="budho" else torso)
    s(kind+" · collar",(0,-.10,top-.22),(.26,.21,.15),CREAM)
    s(kind+" · head",(0,-.03,headz),(.29 if broad else .25,.28,.36 if kind=="udo" else .32),skin)
    # hair, ears and animated-looking moustache silhouette
    if kind in ("hijibijbij","udo"):
        for i in range(7):
            s(kind+" · unruly hair",(-.28+i*.09,-.03,headz+.28+random.uniform(-.04,.12)),(.10,.12,.14),WOOD_DARK)
    else:
        s(kind+" · hair cap",(0,-.02,headz+.23),(.30,.29,.12),WOOD_DARK)
    s(kind+" · nose",(.03,-.30,headz-.02),(.06,.09,.12),skin)
    for side in (-1,1):
        s(kind+" · eye",(side*.105,-.276,headz+.08),(.045,.025,.05),EYE)
        s(kind+" · ear",(side*.30,-.02,headz),(.07,.10,.11),skin)
    for side in (-1,1):
        moust= s(kind+" · curling moustache",(side*.115,-.315,headz-.13),(.14,.075,.075),WOOD_DARK)
        moust.rotation_euler[1]=side*.25
    if kind in ("udo","budho","nyara"):
        for side in (-1,1):
            parent(torus(kind+" · round spectacles",(side*.105,-.32,headz+.075),.09,.018,BRASS,(math.pi/2,0,0)),root)
        pipe(kind+" · glasses bridge",[(-.015,-.33,headz+.075),(.015,-.33,headz+.075)],.018,BRASS)
    # Arms: Hijibijbij raises one hand; Udo points; the others hold a file or keep hands near the waist.
    if kind=="hijibijbij":
        c(kind+" · raised sleeve",(.28,0,top-.31),(.62,-.05,top+.04),.15,CREAM)
        c(kind+" · raised forearm",(.62,-.05,top+.04),(.82,-.13,top+.28),.09,skin)
        s(kind+" · open palm",(.88,-.14,top+.30),(.14,.09,.11),skin)
        for j in range(4): c(kind+" · open finger",(.89+j*.015,-.16,top+.32),(.97+j*.035,-.16,top+.45-(j%2)*.06),.035,skin,8,.02)
        c(kind+" · lowered arm",(-.28,0,top-.30),(-.22,-.12,1.15),.12,CREAM)
        s(kind+" · hand",(-.22,-.15,1.10),(.11,.10,.14),skin)
    elif kind=="udo":
        c(kind+" · pointing sleeve",(.25,0,top-.34),(.48,-.10,top-.08),.14,BLUE)
        c(kind+" · pointing arm",(.48,-.10,top-.08),(.82,-.16,top-.02),.085,skin)
        c(kind+" · accusing finger",(.80,-.18,top-.01),(1.12,-.21,top-.02),.045,skin,8,.018)
        c(kind+" · other sleeve",(-.25,0,top-.34),(-.38,-.06,1.12),.13,BLUE)
        parent(cube("udo · paper bundle",(-.52,-.18,1.35),(.24,.08,.60),PAPER,.018),root)
    else:
        for side in (-1,1):
            c(kind+" · sleeve",(side*.28,0,top-.34),(side*.43,-.06,1.21),.14,CREAM)
            s(kind+" · hand",(side*.43,-.08,1.14),(.11,.10,.12),skin)
    # Loose dhoti / trousers, legs and sandals.
    for side in (-1,1):
        sx=side*(.17 if not broad else .25)
        s(kind+" · lower garment",(sx,.01,.67),(.19 if not broad else .25,.25,.44),trouser)
        c(kind+" · calf",(sx,.01,.40),(sx+side*.035,-.025,.14),.09,skin if kind=="udo" else trouser)
        s(kind+" · sandal",(sx,-.13,.08),(.17,.30,.075),WOOD_LIGHT)
    if kind=="hijibijbij":
        # A checked scarf with two cloth tails.
        torus(kind+" · scarf collar",(0,-.20,top-.25),.27,.075,RUG,(math.pi/2,0,0))
        tail=cube(kind+" · scarf tail",(.38,.05,top-.45),(.12,.13,.72),RUG,.04)
        tail.rotation_euler[1]=-.22
        parent(tail,root)
        cyl(kind+" · cap",(0,0,top-.10),(0,0,top+.08),.21,WOOD_LIGHT,10,.11)
    elif kind=="udo":
        torus(kind+" · long scarf",(-.18,-.23,1.65),.14,.06,CREAM,(math.pi/2,0,0))
    elif kind=="nyara":
        parent(cube("nyara · official paper",(.52,-.22,1.45),(.28,.045,.38),PAPER,.01),root)
    root.location=(x,y,0)
    return root

def build_exterior():
    stage_base(PLASTER_LIGHT, STONE)
    cube("Bhootnath Lane facade",(0,3.72,3.0),(12,.32,6),PLASTER_LIGHT,.02)
    for x in (-4.3,-1.45,1.45,4.3): window("street shuttered window",x,3.7,1.55,1.72)
    add_arch(0,3.42,2.95,.92,WOOD_DARK,.11)
    room_door("bureau entry",0,3.32,1.48,1.62,2.85,False)
    cube("office name plaque",(0,3.34,4.32),(2.55,.20,.56),WOOD_DARK,.045)
    cube("plaque brass inset",(0,3.21,4.32),(2.36,.03,.38),BRASS,.018)
    for i in range(9): cube("plaque engraved dash",(-.82+i*.205,3.185,4.32),(.105,.012,.035),WOOD_DARK,.005)
    # Streetlamp with acorn lantern and four glass panes.
    cyl("streetlamp post",(4.9,-1.3,.15),(4.9,-1.3,4.65),.075,IRON,16)
    for z in (.45,2.1,4.25): torus("lamp post collar",(4.9,-1.3,z),.10,.025,BRASS)
    pipe("lamp crook",[(4.9,-1.3,4.35),(4.9,-1.3,4.9),(4.66,-1.3,5.04)],.06,IRON)
    cube("lantern housing",(4.55,-1.3,4.76),(.46,.42,.48),IRON,.055)
    cube("lantern amber glass",(4.55,-1.3,4.76),(.31,.30,.32),LAMP,.025)
    cyl("lantern roof",(4.55,-1.3,5.0),(4.55,-1.3,5.16),.30,WOOD_DARK,8,0.08)
    # Tea kiosk, striped awning and hanging board at left.
    cube("tea kiosk counter",(-4.25,-1.2,1.08),(2.05,1.1,.95),WOOD_DARK,.07)
    cube("tea kiosk counter lip",(-4.25,-1.2,1.60),(2.20,1.2,.14),WOOD_LIGHT,.04)
    for x in (-5.18,-4.72,-4.26,-3.8,-3.34):
        cloth=cube("tea awning stripe",(x,-1.05,2.24),(.46,1.38,.16),RUG if int((x+6)*10)%2 else CREAM,.025)
        cloth.rotation_euler[1]=-.12
    cube("tea kiosk hanging board",(-4.15,-.68,2.74),(1.52,.12,.54),WOOD_DARK,.03)
    torus("tea sign hook",(-4.15,-.68,3.13),.08,.02,BRASS,(math.pi/2,0,0))
    kettle(-4.35,-1.55,1.68)
    # Rickshaw: chassis, two spoked wheels, seat and shafts.
    for x in (-2.35,-.48):
        torus("rickshaw wheel",(x,-2.15,.52),.48,.045,IRON,(math.pi/2,0,0))
        cyl("rickshaw hub",(x,-2.15,.52),(x,-2.31,.52),.09,BRASS,16)
        for a in range(12):
            t=a*math.tau/12
            pipe("rickshaw spoke",[(x,-2.23,.52),(x+math.sin(t)*.44,-2.23,.52+math.cos(t)*.44)],.012,BRASS)
    cube("rickshaw footboard",(-1.4,-2.15,.60),(1.55,.65,.16),WOOD_DARK,.04)
    cube("rickshaw upholstered seat",(-1.4,-2.15,1.22),(1.1,.57,.20),RUG,.08)
    for x in (-1.85,-.95): cube("rickshaw canopy post",(x,-2.15,1.68),(.06,.06,.92),WOOD,.015)
    cube("rickshaw canopy",(-1.4,-2.15,2.15),(1.5,.92,.14),RUG,.06)
    pipe("rickshaw shaft",[(-2.1,-2.15,.58),(-3.2,-2.15,.35),(-3.55,-2.15,.35)],.055,WOOD_LIGHT)
    # Overhead electric wires.
    for z in (5.3,5.55):
        pipe("overhead tram wire",[(-6,-.8,z),(-3,-.8,z-.35),(0,-.8,z-.15),(3,-.8,z-.4),(6,-.8,z)],.018,IRON)
    # Two pedestrians as distant full-volume silhouettes.
    for i,x in enumerate((-5.1,3.35)):
        ball("passerby head",(x,.0,1.85),(.18,.18,.22),SKIN)
        ball("passerby coat",(x,.0,1.2),(.26,.22,.52),BLUE if i else GREEN)
        for side in (-1,1):
            cyl("passerby leg",(x+side*.11,0,.80),(x+side*.16,-.02,.15),.07,WOOD_DARK,9)
            cyl("passerby arm",(x+side*.22,0,1.5),(x+side*.28,-.02,1.02),.06,SKIN,9)
    # Distinct small street cat on the step.
    add_cat_model("street-cat",2.35,-2.2,.42)

def build_side_lane():
    stage_base(PLASTER_DARK, STONE)
    cube("lane wall damp plaster",(0,3.73,3.0),(11.8,.36,6),PLASTER_DARK,.04)
    for x in (-4.6,-2.0,2.05,4.55):
        pipe("rainwater stain",[(x,3.52,5.6),(x+.08,3.49,4.7),(x-.05,3.48,3.8)],.045,PLASTER)
    add_arch(-1.7,3.45,3.05,.88,WOOD_DARK,.09)
    room_door("side lane entry",-1.7,3.28,1.5,1.48,2.8,False)
    cyl("lane lamp arm",(3.3,3.25,4.0),(3.75,3.25,4.0),.05,IRON)
    cube("lane wall lamp",(3.76,3.22,3.76),(.35,.25,.42),IRON,.03)
    ball("lane lamp globe",(3.76,3.04,3.76),(.13,.07,.15),LAMP)
    cube("lane bench seat",(1.55,1.4,.61),(2.1,.62,.14),WOOD_LIGHT,.04)
    for x in (.65,2.45): cube("lane bench leg",(x,1.4,.29),(.12,.48,.58),IRON,.02)
    for i in range(9):
        x=random.uniform(-4.5,4.3); y=random.uniform(-3.2,2.3); z=.05
        leaf=ball("drifting pipal leaf",(x,y,z),(.12,.05,.025),GREEN,10,6)
        leaf.rotation_euler[2]=random.random()*math.tau
    cube("lane drain",(0,-3.4,.02),(4.0,.12,.025),IRON,.01)
    for x in [i*.18-1.7 for i in range(20)]: cube("drain slot",(x,-3.4,.04),(.025,.10,.025),WOOD_DARK,.003)

def build_tea_stall():
    stage_base(PLASTER, TILE)
    window("tea stall rear shutter",0,3.55,3.3,1.55)
    cube("stall serving counter",(0,.55,1.05),(4.2,1.0,.92),WOOD_DARK,.08)
    cube("counter polished top",(0,.5,1.56),(4.45,1.18,.16),WOOD_LIGHT,.045)
    for x in (-1.35,-.45,.45,1.35): cube("counter panel",(x,.015,1.0),(.72,.04,.62),WOOD,.025)
    # Striped canvas canopy with scalloped edge.
    for i in range(9):
        x=-2.2+i*.55
        stripe=cube("canvas awning stripe",(x,1.75,3.18),(.56,2.15,.14),RUG if i%2==0 else CREAM,.025)
        stripe.rotation_euler[0]=-.04
        ball("awning scallop",(x, .70,3.09),(.29,.08,.14),RUG if i%2==0 else CREAM)
    for x in (-2.2,2.2): cyl("awning iron post",(x,1.75,.15),(x,1.75,3.30),.07,IRON,12)
    kettle(-.95,-.05,1.66)
    for x in (-.3,.3):
        cyl("earthen tea cup",(x,-.14,1.63),(x,-.14,1.78),.10,PLASTER_LIGHT,16,.13)
        torus("tea cup rim",(x,-.14,1.78),.105,.012,BRASS)
    # Steam in a named volume, exported as mesh curves and animated by the viewer.
    steam=empty("steam-plume",(-.95,-.05,1.95))
    for i in range(3):
        pipe("steam curl",[(-.95+i*.09,-.05,1.95),(-1.02+i*.08,-.05,2.12),(-.91+i*.08,-.05,2.27),(-.99+i*.08,-.05,2.46)],.025,PLASTER_LIGHT)
    bench= cube("tea bench",(3.35,-.25,.50),(2.2,.72,.14),WOOD_LIGHT,.04)
    for x in (2.45,4.25): cube("bench trestle",(x,-.25,.25),(.12,.52,.5),WOOD_DARK,.02)
    hanging_lamp(3.2,2.25,4.9)
    for i in range(4): books("tea stall biscuit tins",-2.4+i*.32,.58,1.66,1)

def build_reception():
    stage_base(PLASTER_LIGHT, WOOD)
    window("reception tall window",-3.9,3.6,1.55,2.05)
    room_door("reception side door",4.5,3.44,1.45,1.2,2.7,True)
    desk("reception counter",-.7,.55,1.10,4.4,1.0)
    cube("counter marble strip",(-.7,.05,1.21),(4.5,.16,.08),STONE,.02)
    for x in (-2.4,-1.2,0,1.2): cube("counter brass grille",(x,.015,1.70),(.035,.025,.78),BRASS,.008)
    cube("visitor ledger",(-1.45,-.05,1.27),(.60,.44,.07),PAPER,.02)
    for i in range(5): cube("ledger rule",(-1.45,-.20+i*.07,1.312),(.40,.008,.006),PAPER_DARK,.001)
    telephone(.45,-.08,1.31)
    for x in (-4.2,3.0):
        office_chair("waiting chair",x,-.75,.04)
        cube("waiting chair cushion",(x,-.75,.81),(.57,.52,.10),RUG,.04)
    clock(4.35,3.48,4.48)
    hanging_lamp(-.5,.75,5.3)
    frame("visitor instructions frame",-4.2,3.42,2.8,1.0,1.45)
    cube("queue number pedestal",(2.0,-.30,1.0),(.36,.32,.95),WOOD_DARK,.035)
    cube("queue number brass plate",(2.0,-.49,1.28),(.27,.03,.25),BRASS,.015)

def build_main_hall():
    stage_base(PLASTER, WOOD)
    for x in (-4.35,-1.45,1.45,4.35): window("hall sash window",x,3.75,1.30,1.8)
    for x in (-2.7,0,2.7):
        desk("clerks shared desk",x,.38,1.02,2.05,.9)
        typewriter(x-.35,.10,1.15)
        paper_stack("flying forms waiting to be filed",x+.58,.12,1.18,random.randint(4,8))
        office_chair("clerk chair",x,-.85,.02)
    for x in (-3.7,0,3.7): hanging_lamp(x,1.6,5.45)
    fan(0,1.4,5.9)
    for x in (-5.15,5.15):
        cube("hall filing cabinet",(x,2.9,1.45),(.86,1.05,2.75),WOOD_DARK,.06)
        for i in range(5):
            cube("cabinet drawer",(x,2.34,.49+i*.48),(.72,.05,.38),WOOD,.02)
            ball("cabinet pull",(x,2.28,.49+i*.48),(.055,.03,.045),BRASS,10,6)
    frame("portrait of previous undersecretary",-3.2,3.42,4.25,.9,1.2)
    frame("portrait of a chair that resigned",3.2,3.42,4.25,.9,1.2)

def build_accounting():
    stage_base(PLASTER, WOOD)
    window("accounting barred window",4.0,3.7,1.35,1.65)
    for x in (-4.1,-2.4,.5,3.0):
        cube("account shelf uprights",(x,3.05,2.35),(.11,.45,3.2),WOOD_DARK,.02)
    for z in (1.1,1.8,2.5,3.2,3.9): cube("ledger shelf",(-3.0,3.05,z),(2.3,.56,.13),WOOD_LIGHT,.025)
    for i in range(7):
        x=-3.95+i*.31
        books("bound accounts",x,2.72,1.22,5)
    desk("Kakkeshwar's desk",.25,-.05,1.0,3.25,1.22)
    abacus(-.4,-.13,1.24)
    # Brass and bakelite calculating machine.
    cube("adding machine base",(.85,-.10,1.24),(.72,.52,.24),IRON,.06)
    for row in range(4):
        for col in range(4): ball("adding machine key",(.60+col*.14,-.24+row*.11,1.40),(.042,.042,.035),BRASS,8,5)
    cube("adding machine paper roll",(.85,.11,1.58),(.58,.025,.38),PAPER,.01)
    paper_stack("ledgers awaiting arithmetic",1.35,-.05,1.25,8)
    office_chair("accountant chair",.35,-1.35,.02)
    hanging_lamp(1.2,1.0,5.3)
    for i in range(3): frame("accounting certificates",-4.1+i*1.25,3.40,4.55,1.0,.62)
    clock(4.3,3.43,4.55)

def build_archive():
    stage_base(PLASTER_DARK, WOOD_DARK)
    # Deep shelves on three walls, each loaded with individually modeled books and boxes.
    for side in (-1,1):
        x=side*4.55
        for z in (.8,1.65,2.5,3.35,4.2): cube("archive wall shelf",(x,2.92,z),(2.3,.65,.13),WOOD_LIGHT,.025)
        for i in range(9):
            bx=side*4.55-1.02+i*.255
            for z in (1.0,1.85,2.7,3.55):
                h=random.uniform(.40,.70)
                cube("clothbound archive volume",(bx,2.88,z+h/2),(.20,.38,h),[WOOD,RUG,SLATE,GREEN][i%4],.012)
                cube("brass file label",(bx,2.66,z+.13),(.11,.02,.11),BRASS,.008)
    for x in (-3.9,-1.3,1.3,3.9):
        cube("central archive cabinet",(x,2.0,1.62),(1.05,.98,3.15),WOOD_DARK,.05)
        for i in range(6):
            cube("archive card drawer",(x,1.48,.40+i*.45),(.88,.06,.32),WOOD,.02)
            cube("card drawer label",(x,1.44,.42+i*.45),(.23,.025,.10),BRASS,.006)
            ball("drawer keyhole",(x,1.42,.39+i*.45),(.025,.015,.04),IRON,8,5)
    # Aged cobweb strands tucked into upper corners.
    for cx in (-5.35,-4.45,4.45,5.35):
        for i in range(5):
            pipe("dusty cobweb strand",[(cx,3.20,5.45),(cx+(i-2)*.13,3.18,4.7)],.008,PLASTER_LIGHT)
    hanging_lamp(0,1.9,5.25)
    for i in range(3): paper_stack("unclaimed archive slips",-1+i, -.65, .18+i*.04,4)

def build_director():
    stage_base(PLASTER_LIGHT, WOOD)
    for x in (-4.25,4.25): window("chamber shuttered window",x,3.7,1.4,1.8)
    for i,x in enumerate((-3.8,-2.25,-.7,.85,2.4,3.95)):
        frame("framed certificate",x,3.41,4.28,1.12,1.38)
        cube("certificate seal",(x,3.24,4.18),(.14,.025,.14),RUG,.055)
    desk("director's broad desk",0,.55,1.10,4.0,1.35)
    cube("desk blotter",(0,-.08,1.20),(2.35,.84,.045),GREEN,.018)
    books("director's statutes",-1.25,-.10,1.28,5)
    # Brass seal stamp and ink stand.
    cyl("bureau seal handle",(.92,-.04,1.20),(.92,-.04,1.52),.075,WOOD_LIGHT,12,.12)
    cyl("bureau seal base",(.92,-.04,1.14),(.92,-.04,1.21),.17,BRASS,20)
    ball("ink pot",(1.45,.02,1.30),(.12,.12,.12),WOOD_DARK)
    office_chair("director's high chair",0,1.72,.04)
    cube("director chair crown",(0,2.05,2.46),(.76,.15,.38),WOOD_LIGHT,.10)
    hanging_lamp(0,.60,5.35)
    rug=cube("faded visitor rug",(0,-1.2,.025),(4.8,1.25,.045),RUG,.06)

def build_corridor():
    stage_base(PLASTER_DARK, WOOD)
    # Perspective is reinforced with repeated tall doors and a stepped stair returning into shadow.
    for i,x in enumerate((-4.65,-2.32,0,2.32,4.65)):
        w=1.12 if i!=2 else 1.25
        root=room_door("corridor door",x,3.39,1.45,w,2.78, swing=(i==2))
        cube("door number plate",(x,3.18,2.46),(.38,.035,.19),BRASS,.018)
        for dash in (-.10,0,.10): cube("engraved door digit",(x+dash,3.155,2.46),(.035,.012,.075),WOOD_DARK,.004)
        ball("door knob",(x+w*.36,3.08,1.40),(.06,.04,.06),BRASS,10,6)
    for i in range(7):
        cube("stair tread",(4.75-i*.36,-1.5+i*.58,.16+i*.23),(2.1,1.0,.28),WOOD_LIGHT,.04)
    # Banister and iron balusters.
    pipe("stair hand rail",[(3.65,-2.2,.85),(4.35,-1.6,1.20),(5.0,-.9,1.55),(5.8,-.2,2.0)],.075,WOOD_DARK)
    for i in range(6):
        x=3.9+i*.31; y=-1.9+i*.34; z=.9+i*.20
        cyl("stair baluster",(x,y,.20),(x,y,z),.026,IRON,8)
    for x in (-4.7,-2.3,0): frame("corridor ancestor portrait",x,3.39,4.45,.75,1.0)
    # Uncanny shadow is a genuine flat mesh with volume, animated as a group in React.
    shadow=empty("moving-shadow",(-2.8,-1.1,.04))
    ob=cube("shadow without an owner",(0,0,.012),(1.5,.62,.018),WOOD_DARK,.16)
    ob.parent=shadow; ob.matrix_parent_inverse=shadow.matrix_world.inverted()
    for i in range(3):
        cyl("shadow fingers",(.55,-.12,.03),(.92+i*.13,-.18,.03),.035,WOOD_DARK,7,.006).parent=shadow
    hanging_lamp(-3.7,1.2,5.3)
    clock(1.1,3.4,4.8)

BUILDERS={"exterior":build_exterior,"side-lane":build_side_lane,"tea-stall":build_tea_stall,"reception":build_reception,"main-hall":build_main_hall,"accounting":build_accounting,"archive":build_archive,"director":build_director,"corridor":build_corridor}

for room, builder in BUILDERS.items():
    COLL=bpy.data.collections.new("ROOM · "+room)
    bpy.context.scene.collection.children.link(COLL)
    builder()
    # Every room contains the whole independently selectable cast. Their roots stay stable across rooms.
    for actor,x in (("cat",-4.8),("kakkeshwar",-2.9),("hijibijbij",-1.0),("udo",.95),("budho",2.9),("nyara",4.8)):
        if actor=="cat": add_cat_model("actor-cat",x,-1.78,.78)
        elif actor=="kakkeshwar": add_crow("actor-kakkeshwar",x,-1.78)
        else: add_human(actor,x,-1.78)
    # Select just this set and export a portable room GLB.
    bpy.ops.object.select_all(action="DESELECT")
    for ob in COLL.objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active=next(iter(COLL.objects))
    path=os.path.join(OUT,room+".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_lights=False, export_cameras=False)
    print("EXPORTED",room,path,"objects",len(COLL.objects))

# Make an orderly editable project with a clear Outliner, room collections, and saved viewport.
COLL=None
for ob in bpy.context.selected_objects:
    ob.select_set(False)
for collection in bpy.context.scene.collection.children:
    if collection.name.startswith("ROOM · "):
        hidden = collection.name != "ROOM · exterior"
        collection.hide_viewport = hidden
        collection.hide_render = hidden
bpy.ops.wm.save_as_mainfile(filepath=BLEND)
print("SAVED",BLEND)
