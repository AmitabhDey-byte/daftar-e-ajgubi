"""Refine an existing bureau-world.blend in place and publish its room meshes."""
import math
import os
import random
import re
import sys
from collections import defaultdict
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / "art-source" / "quality-review"
ROOMS = {
    c.name.split(" · ", 1)[1]: c
    for c in bpy.context.scene.collection.children if c.name.startswith("ROOM · ")
}
SCENE = bpy.context.scene
RNG = random.Random(1924)
FONT = bpy.data.fonts.load(os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts", "georgia.ttf"), check_existing=True)
COLLECTION = None


def name_of(obj):
    return re.sub(r"\.\d{3,}$", "", obj.name)


def material(name, color, roughness=.78, metallic=0, emission=0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Emission Color"].default_value = (*color, 1)
    bsdf.inputs["Emission Strength"].default_value = emission
    mat.diffuse_color = (*color, 1)
    return mat


def surface(name, base, kind, roughness=.83, metallic=0):
    """One repeating color map per surface family, packed in the blend and GLBs."""
    mat = material(name, base, roughness, metallic)
    n = 384
    rng = np.random.default_rng(1924)
    yy, xx = np.indices((n, n), dtype=np.float32) / n

    def noise(nx, ny):
        grid = rng.random((ny, nx), dtype=np.float32)
        x, y = xx * nx, yy * ny
        i, j = x.astype(int), y.astype(int)
        u, v = x - i, y - j
        u, v = u*u*(3-2*u), v*v*(3-2*v)
        return (grid[j, i]*(1-u) + grid[j, (i+1)%nx]*u)*(1-v) + (grid[(j+1)%ny, i]*(1-u) + grid[(j+1)%ny, (i+1)%nx]*u)*v

    broad = noise(6, 7)
    grain = rng.random((n, n), dtype=np.float32)
    strength = .68 + broad*.48 + noise(43, 40)*.15 + grain*.075
    if kind == "plaster":
        stains = np.clip((noise(18, 5)*.7 + broad*.3 - .59)*2.0, 0, .36)
        strength -= stains*.68 + np.where(noise(53, 46) > .83, .13, 0)
    elif kind == "wood":
        strength = .52 + noise(5, 91)*.35 + noise(9, 168)*.29 + broad*.14
        strength -= np.where(noise(7, 109) > .87, .17, 0)
        strength += np.where(noise(23, 151) > .93, .25, 0)
    elif kind == "paint":
        strength = .68 + broad*.48 + noise(7, 102)*.14
        strength = np.where(noise(31, 47)*.75 + noise(9, 7)*.25 > .83, .44, strength)
    elif kind == "tile":
        ix, iy = (xx*8).astype(int), (yy*8).astype(int)
        dx, dy = (xx*8)%1, (yy*8)%1
        joints = (np.minimum(np.minimum(dx,1-dx), np.minimum(dy,1-dy)) < .026)
        border = (ix == 0) | (ix == 7) | (iy == 0) | (iy == 7)
        motif = (abs(dx-.5) + abs(dy-.5)) < .29
        strength = strength * rng.uniform(.78, 1.17, (8,8))[iy,ix]
        strength *= np.where(border, .60, 1.0)
        strength *= np.where(motif & ((ix+iy)%2 == 0), .68, 1)
        strength = np.where(joints, .36 + grain*.12, strength)
    elif kind == "metal":
        strength = .47 + broad*.65 + noise(32,38)*.18 + grain*.06
    linear = np.clip(strength[:,:,None] * np.array(base)[None,None,:], 0, 1)
    srgb = np.where(linear < .0031308, linear*12.92, 1.055*linear**(1/2.4)-.055)
    pixels = np.ones((n,n,4), dtype=np.float32)
    pixels[:,:,:3] = srgb
    image = bpy.data.images.new(name + " · surface", width=n, height=n, alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    tree = mat.node_tree
    texture = tree.nodes.new("ShaderNodeTexImage")
    texture.image = image
    texture.label = "Packed repeating surface"
    tree.links.new(texture.outputs["Color"], tree.nodes.get("Principled BSDF").inputs["Base Color"])
    bump = tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .25
    bump.inputs["Distance"].default_value = .024 if kind == "plaster" else .012
    tree.links.new(texture.outputs["Color"],bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"],tree.nodes.get("Principled BSDF").inputs["Normal"])
    return mat


PLASTER = surface("limewash · sun worn", (.59,.48,.33), "plaster", .91)
IVORY = surface("limewash · old ivory", (.49,.39,.28), "plaster", .90)
DAMP = surface("damp ochre shadow", (.26,.22,.17), "plaster", .94)
TEAK = surface("teak · hand rubbed", (.147,.078,.039), "wood", .73)
EDGE = surface("old teak edge", (.235,.123,.055), "wood", .68)
BLACK = surface("blackened timber", (.076,.043,.024), "wood", .81)
BRASS = surface("tarnished brass", (.48,.32,.138), "metal", .56, .52)
GREEN = surface("bureau · chipped green paint", (.127,.203,.133), "paint")
TILES = surface("bureau · worn encaustic tiles", (.34,.24,.17), "tile")
STONE = surface("worn grey stone", (.28,.23,.17), "plaster")
BURGUNDY = surface("faded madder", (.28,.071,.063), "paint", .87)
IRON = material("forged iron", (.075,.089,.083), .69, .42)
GLASS = material("smoky bottle glass", (.12,.22,.19), .47, .12)
AMBER = material("bureau · opal glass", (.86,.44,.12), .56, emission=.65)
FROST = material("bureau · daylight through frosted glass", (.36,.55,.54), .64, emission=.43)
INK = material("ledger ink", (.052,.035,.023))
PAPER = material("aged paper", (.60,.49,.32), .91)
BRICK = material("bureau · exposed brick", (.29,.119,.067), .93)
LINE = material("bureau · brass lettering", (.54,.38,.19), .61, .22)


def project_uv(mesh, spacing=2.0, horizontal=False):
    uv = mesh.uv_layers.active or mesh.uv_layers.new(name="Surface")
    for poly in mesh.polygons:
        axis = 2 if horizontal else max(range(3), key=lambda i: abs(poly.normal[i]))
        u, v = [(1,2),(0,2),(0,1)][axis]
        for li in poly.loop_indices:
            xyz = mesh.vertices[mesh.loops[li].vertex_index].co
            uv.data[li].uv = (xyz[u]/spacing + .5, xyz[v]/spacing + .5)


def mesh_object(name, vertices, faces, mat, location=(0,0,0), bevel=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh.materials.append(mat)
    project_uv(mesh)
    obj = bpy.data.objects.new(name, mesh)
    COLLECTION.objects.link(obj)
    obj.location = location
    if bevel:
        modifier = obj.modifiers.new("Worn edges", "BEVEL")
        modifier.width, modifier.segments = bevel, 2
        modifier.harden_normals = True
    return obj


def box(name, at, size, mat, bevel=.018):
    x, y, z = [v/2 for v in size]
    return mesh_object(name, [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),
                              (-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],
                       [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], mat, at, bevel)


def rod(name, start, end, radius, mat, tip=None, sides=10):
    vector = Vector(end) - Vector(start)
    tip = radius if tip is None else tip
    verts = [(math.cos(i*math.tau/sides)*r, math.sin(i*math.tau/sides)*r,z)
             for z,r in ((0,radius),(vector.length,tip)) for i in range(sides)]
    sides_faces = [(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
    obj = mesh_object(name, verts, [tuple(range(sides-1,-1,-1)),tuple(range(sides,2*sides)),*sides_faces], mat, start)
    obj.rotation_euler = vector.to_track_quat("Z", "Y").to_euler()
    for p in list(obj.data.polygons)[2:]:
        p.use_smooth = True
    return obj


def label(name, value, at, height, mat=LINE, angle=math.pi/2):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body, curve.font, curve.align_x = value, FONT, "CENTER"
    curve.size, curve.extrude, curve.resolution_u = height, .0015, 2
    curve.materials.append(mat)
    obj = bpy.data.objects.new(name, curve)
    COLLECTION.objects.link(obj)
    obj.location, obj.rotation_euler.x = at, angle
    return obj


def line(name, points, radius, mat):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", radius, 1
    spline = curve.splines.new("POLY")
    spline.points.add(len(points)-1)
    for handle, point in zip(spline.points, points):
        handle.co = (*point, 1)
    obj = bpy.data.objects.new(name, curve)
    COLLECTION.objects.link(obj)
    curve.materials.append(mat)
    return obj


def mount(obj, parent):
    bpy.context.view_layer.update()
    world = obj.matrix_world.copy()
    obj.parent = parent
    obj.matrix_world = world


def plaque(name, title, subtitle, x, y, z, width, height):
    box(name+" / back", (x,y,z), (width,.12,height), TEAK)
    box(name+" / inlaid brass", (x,y-.076,z), (width-.075,.028,height-.075), BRASS, .014)
    box(name+" / inset enamel", (x,y-.095,z), (width-.14,.017,height-.13), BLACK, .010)
    label(name+" / title", title, (x,y-.108,z+height*.055), min(height*.37,width/max(len(title),1)*1.48))
    if subtitle:
        label(name+" / subtitle", subtitle, (x,y-.109,z-height*.25), height*.16)
    for sign in (-1,1):
        rod(name+" / screw", (x+sign*(width/2-.062),y-.108,z),
            (x+sign*(width/2-.062),y-.132,z), .016, IRON)


def place_window(x, y, z, w, h, exterior=False):
    tag = "Sash window"
    box(tag+" / masonry reveal", (x,y+.035,z), (w+.22,.19,h+.22), STONE)
    box(tag+" / dark jamb", (x,y-.08,z), (w,.13,h), BLACK)
    box(tag+" / glazing", (x,y-.155,z), (w-.14,.034,h-.17), GLASS if exterior else FROST, .008)
    for dx in (-w*.32, 0, w*.32):
        box(tag+" / glazing bar", (x+dx,y-.189,z), (.03,.036,h-.16), TEAK, .004)
    for dz in (-h*.23, h*.12):
        box(tag+" / sash meeting rail", (x,y-.18,z+dz), (w-.10,.043,.051), TEAK, .005)
    box(tag+" / sill", (x,y-.14,z-h/2-.064), (w+.31,.31,.13), STONE, .027)
    box(tag+" / hood mould", (x,y-.09,z+h/2+.064), (w+.29,.27,.12), PLASTER, .023)
    if exterior:
        for side in (-1,1):
            cx = x+side*(w*.70)
            plank = box(tag+" / shutter leaf", (cx,y-.18,z), (w*.405,.095,h*.98), GREEN)
            plank.rotation_euler.z = side*.20
            for j in range(10):
                slat = box(tag+" / shutter louvre",(cx,y-.235,z-h*.38+j*h*.082), (w*.358,.033,.026), BLACK, .004)
                slat.rotation_euler.z = side*.20
            for dz in (-h*.34,h*.34):
                box(tag+" / iron hinge", (cx-side*w*.17,y-.26,z+dz), (.086,.026,.037), IRON, .005)


def floor_and_wall(room, objects):
    outdoor = room in {"exterior","side-lane","tea-stall"}
    slab = next(obj for obj in objects if name_of(obj) == "raised room floor")
    slab.data.materials[0] = BLACK
    for obj in objects:
        name = name_of(obj)
        if name == "floor board seam":
            bpy.data.objects.remove(obj, do_unlink=True)
        elif name in {"back wall","left return wall","right return wall","Bhootnath Lane facade","lane wall damp plaster"}:
            project_uv(obj.data, 3.9)
            if room == "exterior" and "return wall" in name:
                obj.scale.z = .53
                obj.location.z = 1.6
                obj.data.materials[0] = IVORY
    top = box("Set base / paving", (0,.10,.002), (11.87,8.08,.035), STONE if outdoor else TILES, .008)
    project_uv(top.data, 4.1 if outdoor else 4.0, horizontal=True)
    box("Set base / stepped front edge", (0,-3.98,-.16),(12.06,.15,.18), TEAK, .027)
    box("Set base / fine edge", (0,-4.062,-.105),(11.89,.016,.023), BRASS, .003)
    if outdoor:
        # Grooves are spaced into staggered courses. The stone itself is one mesh.
        for row in range(14):
            y = -3.65 + row*.52
            box("Paving / course joint", (0,y,.022),(11.72,.014,.003), BLACK, 0)
            for col in range(10):
                x = -5.54 + col*1.16 + (row%2)*.48
                box("Paving / staggered joint",(x,y+.26,.022),(.013,.51,.003),BLACK,0)
        for x in (-4.6,4.6):
            box("Paving / sill curb",(x,3.24,.07),(2.55,.43,.13),STONE,.023)
    else:
        for side in (-1,1):
            x = side*5.74
            box("Dado / return", (x, .48,.65), (.095,6.69,1.23), GREEN)
            box("Dado / teak cap", (x-side*.058,.48,1.28),(.14,6.73,.085),TEAK)
            box("Dado / skirting", (x-side*.05,.48,.14),(.12,6.74,.20),BLACK)
            for i in range(10):
                y = -2.51+i*.63
                box("Dado / raised stile",(x-side*.066,y,.71),(.04,.046,.91),TEAK,.006)
        for z in (5.44,5.62):
            box("Cornice / fine cove",(0,3.46,z),(11.81,.095,.065),IVORY,.016)
        door_x = {"reception": [4.5], "corridor": [-4.65,-2.32,0,2.32,4.65]}.get(room, [])
        for x in [i*.78 for i in range(-7,8)]:
            if all(abs(x-d)>1.02 for d in door_x):
                box("Dado / recessed teak panel",(x,3.67,.69),(.73,.135,1.16),TEAK)
                box("Dado / raised inner panel",(x,3.587,.69),(.58,.035,.83),GREEN)


def exterior_details(objects):
    for obj in objects:
        name = name_of(obj)
        if name.startswith("street shuttered window") or name in {"office name plaque","plaque brass inset","plaque engraved dash","tea kiosk hanging board"}:
            bpy.data.objects.remove(obj, do_unlink=True)
        elif name == "lantern amber glass":
            obj.dimensions.x *= 1.44
            obj.dimensions.y *= 1.48
            obj.data.materials[0] = AMBER
        elif name == "lantern housing":
            # The cage should surround the glass, not occlude it.
            x, y, z = obj.location
            bpy.data.objects.remove(obj, do_unlink=True)
            for dx in (-.20,.20):
                for dy in (-.19,.19):
                    rod("Street lantern / cage", (x+dx,y+dy,z-.21),(x+dx,y+dy,z+.21),.021,IRON)
            box("Street lantern / foot",(x,y,z-.22),(.45,.43,.065),IRON)
        elif name == "bureau entry · dark surround":
            obj.data.materials[0] = BLACK
        elif name.startswith("rickshaw canopy"):
            if name == "rickshaw canopy":
                obj.data.materials[0] = BURGUNDY
                obj.rotation_euler.x = -.13
        elif name.startswith("tea awning stripe"):
            bpy.data.objects.remove(obj, do_unlink=True)
    for x in (-4.20,-2.16,2.16,4.20):
        place_window(x,3.46,4.09,1.08,1.58,True)
    for x in (-5.56,-3.21,-1.28,1.28,3.21,5.56):
        box("Facade / pilaster", (x,3.49,2.86),(.25,.24,5.56),IVORY,.035)
        box("Facade / pilaster capital",(x,3.38,5.53),(.43,.32,.21),PLASTER,.03)
        box("Facade / plinth block",(x,3.38,.36),(.39,.37,.54),STONE,.034)
    for z,w,d in ((.24,.22,.16),(.75,.13,.08),(3.05,.20,.12),(5.22,.10,.09),(5.70,.23,.19),(5.91,.16,.29)):
        box("Facade / belt course",(0,3.46,z),(11.86,d,w),PLASTER if z>2 else STONE,.022)
    # A row of consoles, a shadowed gallery and a thin cast iron balcony.
    for x in (-3.20,3.20):
        box("Gallery / balcony apron",(x,3.19,3.03),(3.52,.66,.16),STONE,.033)
        box("Gallery / top rail",(x,2.89,3.51),(3.52,.072,.064),IRON,.012)
        box("Gallery / lower rail",(x,2.89,3.15),(3.52,.061,.046),IRON,.010)
        for i in range(17):
            px = x-1.69+i*.211
            rod("Gallery / baluster",(px,2.89,3.13),(px,2.89,3.51),.015,IRON)
            if i%2==0:
                line("Gallery / spear loop",[(px,2.88,3.16),(px-.063,2.88,3.30),(px,2.88,3.42),(px+.063,2.88,3.30),(px,2.88,3.16)], .011,IRON)
        for dx in (-1.32,0,1.32):
            line("Gallery / stone corbel",[(x+dx,3.42,2.75),(x+dx,3.13,2.84),(x+dx,2.99,3.01)],.078,STONE)
    # Stone portal with individually articulated voussoirs.
    for side in (-1,1):
        for i in range(7):
            box("Portal / stone jamb block",(side*1.02,3.26,.24+i*.41),(.22,.24,.385),STONE,.022)
    for i in range(13):
        theta = math.pi*i/12
        o = box("Portal / arch stone",(math.cos(theta)*1.02,3.25,2.94+math.sin(theta)*1.02),(.25,.29,.25),PLASTER,.022)
        o.rotation_euler.y = -theta
    for i in range(3):
        box("Entrance / worn threshold",(0,3.17-i*.18,.14-i*.044),(2.16+i*.28,.48,.09),STONE,.022)
    plaque("Bureau cartouche","BUREAU OF IMPOSSIBLE AFFAIRS","17 BHOOTNATH LANE  /  CALCUTTA",0,3.24,4.47,2.45,.64)
    plaque("Tea kiosk board","TEA & TALLY","TEA ON CREDIT. ARITHMETIC EXTRA.",-4.18,-.70,2.78,1.76,.49)
    # One continuous awning, with sewn colored panels and a folded valance.
    canvas = material("bureau · unbleached awning canvas",(.58,.47,.32),.94)
    for i in range(9):
        x0 = -5.38+i*.25
        color = canvas if i%2 else BURGUNDY
        vertices = [(x0+dx,y,z) for dx in (0,.125,.25)
                    for y,z in ((-.49,2.57),(-1.08,2.42),(-1.78,2.21),(-1.80,2.04+(.03 if dx==.125 else 0)))]
        faces = [(j+k*4,j+(k+1)*4,j+(k+1)*4+1,j+k*4+1) for k in range(2) for j in range(3)]
        cloth = mesh_object("Tea kiosk / sewn canvas panel",vertices,faces,color)
        cloth.modifiers.new("Canvas thickness","SOLIDIFY").thickness = .012
    for x in (-5.39,-3.13):
        rod("Tea kiosk / trestle",(x,-.55,.40),(x,-.55,2.57),.038,TEAK)
        rod("Tea kiosk / awning arm",(x,-.54,2.53),(x,-1.79,2.21),.026,IRON)
    for x,z in ((-5.32,1.10),(-3.18,.91),(3.54,1.77),(4.99,1.37)):
        for j in range(6):
            dx,dz = RNG.uniform(-.31,.31), RNG.uniform(-.19,.19)
            box("Limewash loss / brick",(x+dx,3.55,z+dz),(.15,.021,.049),BRICK,.009)
    # Long burgundy canvas folds and fine shaft ends retain the original cart.
    for i in range(10):
        x = -2.11+.156*i
        box("Rickshaw / canopy piping",(x,-2.63,2.12),(.10,.052,.15),BURGUNDY,.029)


def paper_group(x, y, z, title):
    for i in range(4):
        paper = box("Desk / loose passing slip",(x+i*.013,y-i*.016,z+i*.011),(.29,.37,.008),PAPER,.002)
        paper.rotation_euler.z = -.14 + i*.055
    for i in range(4):
        box("Desk / ruled stationery",(x,y-.10+i*.037,z+.04),(.172,.004,.002),INK,0)
    plaque("Desk / nameplate", title, "",x+.42,y-.29,z+.09,.59,.14)
    ix,iy = x-.38,y+.10
    rod("Desk / ink bottle",(ix,iy,z),(ix,iy,z+.135),.082,GLASS,sides=8)
    rod("Desk / capped neck",(ix,iy,z+.13),(ix,iy,z+.21),.044,BLACK,sides=8)
    rod("Desk / nib pen",(ix+.10,iy-.09,z+.012),(ix+.29,iy-.19,z+.022),.016,TEAK,tip=.006)


def windows_and_doors(room, objects):
    for obj in objects:
        name = name_of(obj)
        if name.endswith(" · casing"):
            x, _, z = obj.location
            w, _, h = obj.dimensions
            place_window(x,3.38,z,w-.11,h-.10,room in {"side-lane","tea-stall"})
        elif name.endswith(" · six panel door"):
            x,y,z = obj.matrix_world.translation
            width,_,height = obj.dimensions
            frame = [(x-width/2-.13,y+.045,0),(x-width/2-.13,y+.045,height+.15),
                     (x+width/2+.13,y+.045,height+.15),(x+width/2+.13,y+.045,0)]
            line("Door / stepped casing", frame, .044, BLACK)
            line("Door / inset bead", [(a,b-.054,c) for a,b,c in frame], .019, EDGE)
            if obj.parent:
                for label_obj in tuple(COLLECTION.objects):
                    if name_of(label_obj) in {"door number plate","engraved door digit","door knob"} and abs(label_obj.location.x-x) < width/2:
                        if name_of(label_obj) == "engraved door digit":
                            label_obj.location.z = -.25
                        else:
                            mount(label_obj,obj.parent)
            if room == "corridor":
                number = { -4.65:"5",-2.32:"6",0.0:"7½",2.32:"8",4.65:"9" }.get(round(x,2),"7½")
                plate = label("Door / room number",number,(x,y-.205,2.421),.13,BLACK)
                if obj.parent:
                    mount(plate,obj.parent)
        elif name == "opal globe":
            obj.data.materials[0] = AMBER
            x,y,z = obj.location
            rod("Pendant / spun brass shade",(x,y,z+.11),(x,y,z+.33),.37,BRASS,tip=.094,sides=32)
        elif name == "clock ivory face":
            x,y,z = obj.location
            for hour in range(12):
                phi = hour*math.tau/12
                h = box("Clock / minute indices",(x+.274*math.sin(phi),y-.036,z+.274*math.cos(phi)),(.015,.011,.035),INK,.002)
                h.rotation_euler.y = phi
        elif name.endswith(" · turned leg"):
            x,y,z = obj.location
            obj.scale.x *= .68
            obj.scale.y *= .68
            for dz in (-.40,.30):
                rod("Furniture / turned collar",(x,y,z+dz),(x,y,z+dz+.065),.091,TEAK,tip=.073,sides=12)


def stage_details(room, objects):
    if room == "side-lane":
        plaque("Lane enamel plate","BHOOTNATH LANE","PLEASE MIND THE SHADOW",1.65,3.35,3.13,2.75,.49)
        for x in (-5.4,4.6):
            rod("Lane / iron downpipe",(x,3.30,.18),(x,3.30,5.67),.061,IRON)
            for z in (.48,2.05,4.26):
                box("Lane / pipe bracket",(x,3.39,z),(.19,.20,.068),IRON,.012)
    elif room == "tea-stall":
        plaque("Stall enamel sign","CHA / TEA","ONE PICE PER QUESTION",0,3.29,4.86,3.0,.58)
        for i in range(5):
            x = -1.47 + i*.34
            rod("Stall / tea tin",(x,1.08,1.65),(x,1.08,1.91+i%2*.084),.115,[BRASS,BURGUNDY,GREEN][i%3],sides=16)
    elif room == "reception":
        x,y = -.7,.015
        box("Reception / counter front",(x,y-.055,.65),(4.36,.13,1.03),TEAK)
        for i in range(5):
            cx = x+(i-2)*.85
            box("Reception / applied panel",(cx,y-.134,.63),(.76,.048,.75),BLACK)
            box("Reception / green panel field",(cx,y-.168,.63),(.65,.026,.64),GREEN)
        box("Reception / toe rail",(x,y-.15,.19),(4.43,.13,.11),EDGE)
        plaque("Reception / department board","RECEPTION","QUESTIONS TAKEN IN STRICTLY RANDOM ORDER",.94,3.33,4.58,3.42,.71)
        paper_group(-1.69,.33,1.20,"ENQUIRIES")
        plaque("Reception / queue board","TAKE A NUMBER","RETURN IT BEFORE LEAVING",2.52,3.34,2.77,1.13,.50)
        # Rework the receiver from separate pegs into a candlestick phone.
        for obj in objects:
            if name_of(obj) in {"telephone mouthpiece","receiver","telephone cord"}:
                bpy.data.objects.remove(obj,do_unlink=True)
        x,y,z = .37,-.07,1.49
        rod("Telephone / candlestick stem",(x,y,z-.07),(x,y,z+.31),.054,BLACK,sides=20)
        rod("Telephone / transmitter",(x,y,z+.31),(x,y-.13,z+.34),.052,BLACK,tip=.128,sides=24)
        rod("Telephone / earpiece",(x+.20,y,z-.02),(x+.20,y,z+.22),.058,BLACK,tip=.046,sides=16)
        rod("Telephone / receiver hook",(x,y,z+.16),(x+.23,y,z+.16),.022,BRASS)
        line("Telephone / cloth cord",[(x+.21,y,z),(x+.24,y+.11,z-.18),(x+.40,y+.18,z-.23),
                                      (x+.34,y+.22,z-.27),(x+.11,y+.29,z-.27)],.013,BLACK)
    elif room == "main-hall":
        for i,x in enumerate((-2.7,0,2.7)):
            paper_group(x+.36,.58,1.11,("DISPATCH","MISFILED","PENDING")[i])
        plaque("Main hall / board","GENERAL CORRESPONDENCE","ALL FORMS IN TRIPLICATE",0,3.33,4.64,3.34,.52)
    elif room == "accounting":
        paper_group(-.55,.41,1.10,"K. KUCHKUCHE")
        plaque("Accounting / board","ACCOUNTS & ESTIMATES","FRACTIONS REQUIRE A WITNESS",.75,3.31,4.24,2.63,.57)
    elif room == "archive":
        for i,x in enumerate((-3.9,-1.3,1.3,3.9)):
            plaque("Archive / cabinet label",("A—F","G—M","N—S","T—?")[i],"",x,1.47,3.0,.55,.17)
        plaque("Archive / board","RECORDS","FILES NOT YET BORN",0,3.34,4.65,2.48,.52)
    elif room == "director":
        paper_group(-.48,.02,1.22,"THE DIRECTOR")
        plaque("Director / board","THE DIRECTOR","PRESENT IN CERTIFICATE FORM",.0,3.35,5.17,2.90,.49)
    elif room == "corridor":
        plaque("Corridor / wayfinding","SECOND FLOOR","DOOR 7½  /  INTERNAL POST",-.54,3.30,3.82,2.15,.45)


CAST_PLACES = {
    "exterior": [(-4.73,-2.54),(-2.22,-.81),(-.50,-2.92),(1.33,-1.70),(3.08,-2.54),(4.75,-1.29)],
    "reception": [(-4.60,-2.70),(-2.51,-1.57),(-.92,-2.94),(.94,-1.94),(2.68,-2.73),(4.70,-1.57)],
    "corridor": [(-4.71,-2.59),(-3.03,-1.47),(-1.46,-2.89),(.32,-1.66),(2.08,-2.69),(3.14,-3.01)],
}
CAST_IDS = ("cat","kakkeshwar","hijibijbij","udo","budho","nyara")


def refine_cast(room, objects):
    roots = {name_of(o)[6:]:o for o in objects if name_of(o).startswith("actor-")}
    # Earlier room builds left neckwear, a cap and spectacle bridges at world origin.
    for obj in objects:
        name = name_of(obj)
        if name in {"cat · linen neckerchief","hijibijbij · scarf collar","udo · long scarf"}:
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        original_id = {
            "crow · spectacles bridge":"kakkeshwar",
            "udo · glasses bridge":"udo","budho · glasses bridge":"budho","nyara · glasses bridge":"nyara",
            "hijibijbij · cap":"hijibijbij",
        }.get(name)
        if original_id and not obj.parent:
            obj.parent = roots[original_id]
        if name.endswith(" · curling moustache"):
            obj.scale.z *= .61
        if name.endswith(" · hair cap"):
            obj.scale.z *= .68
        if name.endswith(" · unruly hair"):
            obj.scale *= .76
        if name == "crow · crest":
            obj.scale.z *= .61
            obj.rotation_euler.y = .34
        if name.endswith(" · spectacles") or name.endswith(" · round spectacles"):
            obj.data.materials[0] = IRON
        if name.endswith(" · sandal"):
            obj.scale.z *= .68
            obj.data.materials[0] = TEAK
        if obj.type == "MESH" and obj.parent and name.startswith(("hijibijbij · ","udo · ","budho · ","nyara · ","crow · ","cat · ")):
            for slot in obj.material_slots:
                mat = slot.material
                if mat and (mat.name in {"feather sheen","crow feather · blue black","warm opal lamp"} or "skin" in mat.name):
                    shader = mat.node_tree.nodes.get("Principled BSDF")
                    shader.inputs["Roughness"].default_value = .69
                    shader.inputs["Specular IOR Level"].default_value = .28
    positions = CAST_PLACES.get(room,[(-4.75,-2.57),(-2.87,-1.28),(-1.14,-2.88),(.90,-1.8),(2.69,-2.54),(4.62,-1.34)])
    for i, actor in enumerate(CAST_IDS):
        obj = roots[actor]
        x,y = positions[i]
        obj.location = (x,y,.023)
        obj.rotation_euler.z = (-.17,.15,-.13,.13,-.10,.17)[i]
        obj.scale = ((.86,1, .91, .94, .94, .96)[i],)*3
    # The scarves follow the chest with folded edges, leaving the face unobstructed.
    for actor,w,z,mat in (("cat",.25,1.04,bpy.data.materials["muslin"]),("udo",.21,2.25,bpy.data.materials["muslin"]),
                          ("hijibijbij",.25,2.16,BURGUNDY)):
        cat_offset = -.065 if actor=="cat" else 0
        vertices = [(-w,-.16,z),(0,-.36+cat_offset,z-.14),(w,-.16,z+.03),
                    (-w*.79,-.20,z-.10),(0,-.39+cat_offset,z-(.33 if actor=="cat" else .23)),(w*.81,-.21,z-.10)]
        cloth = mesh_object(actor+" / scarf fold",vertices,[(0,3,4,1),(1,4,5,2)],mat)
        cloth.modifiers.new("Folded cloth thickness","SOLIDIFY").thickness = .029
        cloth.parent = roots[actor]
        seam = line(actor+" / scarf braid",[vertices[3],vertices[4],vertices[5]],.011,EDGE if actor=="cat" else BRASS)
        seam.parent = roots[actor]
    for actor in ("hijibijbij","udo","budho","nyara"):
        root = roots[actor]
        # Coat fronts and cloth seams break up the blank torso shapes.
        parts = [o for o in root.children if name_of(o)==actor+" · body"]
        if not parts:
            continue
        part = parts[0]
        z = part.location.z
        for side in (-1,1):
            lapel = box(actor+" / cloth facing", (side*.125,-.254,z+.27),(.105,.07,.57),part.data.materials[0],.031)
            lapel.rotation_euler.y = side*.13
            lapel.parent = root
        for j in range(4):
            button = rod(actor+" / coat button",(0,-.299,z+.14-j*.145),(0,-.348,z+.14-j*.145),.025,BLACK,sides=8)
            button.parent = root


def light(collection, name, kind, location, power, color, size, target=None):
    data = bpy.data.lights.new(name,kind)
    data.energy, data.color = power,color
    if kind == "AREA":
        data.shape, data.size = "DISK",size
        data.use_shadow_jitter = True
    else:
        data.shadow_soft_size = size
    obj = bpy.data.objects.new(name,data)
    collection.objects.link(obj)
    obj.location = location
    if target:
        obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()
    return obj


def room_lighting(room, room_collection, objects):
    for obj in objects:
        name = name_of(obj)
        if name == "opal globe":
            x,y,z = obj.location
            light(room_collection,"Practical / pendant","POINT",(x,y-.055,z-.32),40,(1,.62,.31),.18)
        elif name in {"lantern amber glass","lane lamp globe"}:
            x,y,z = obj.location
            light(room_collection,"Practical / street lantern","POINT",(x,y-.38,z-.18),77,(1,.62,.32),.16)
        elif name.endswith(" · casing") and room not in {"exterior","side-lane","tea-stall"}:
            x,y,z = obj.location
            light(room_collection,"Window / cool daylight","AREA",(x,y-.52,z),135,(.69,.83,1),1.13,(x*.6,-1.2,.38))
    if room in {"reception","main-hall","accounting","archive","director"}:
        # Render only: a small local scattering volume catches the window or pendant light.
        dust = bpy.data.materials.get("Studio / light dust")
        if not dust:
            dust = bpy.data.materials.new("Studio / light dust")
            dust.use_nodes = True
            tree = dust.node_tree
            volume = tree.nodes.new("ShaderNodeVolumePrincipled")
            volume.inputs["Density"].default_value = .022
            volume.inputs["Anisotropy"].default_value = .27
            tree.links.new(volume.outputs["Volume"],tree.nodes.get("Material Output").inputs["Volume"])
            tree.nodes.remove(tree.nodes.get("Principled BSDF"))
        box("Studio / localized dust volume",(-2.35,1.38,3.1),(3.2,4.2,3.65),dust,0)


def setup_studio():
    studio = bpy.data.collections.new("STUDIO · shared diorama camera and lights")
    SCENE.collection.children.link(studio)
    camera = bpy.data.objects.new("Diorama camera",bpy.data.cameras.new("Diorama camera"))
    studio.objects.link(camera)
    camera.location = (0,-17.2,8.0)
    camera.rotation_euler = (Vector((0,.10,2.65))-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.lens = 43
    SCENE.camera = camera
    light(studio,"Studio / daylight key","AREA",(-5,-6,9),1490,(.79,.89,1),3.2,(0,1,1.8))
    light(studio,"Studio / warm bounce","AREA",(5,-4,5.2),720,(1,.71,.46),5.5,(0,.8,2))
    light(studio,"Studio / roof wash","AREA",(1,3.4,8.4),940,(1,.84,.64),3.3,(0,0,0))
    world = SCENE.world or bpy.data.worlds.new("Studio / cool charcoal")
    SCENE.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (.050,.061,.064,1)
    background.inputs["Strength"].default_value = .55
    SCENE.render.engine = "BLENDER_EEVEE"
    SCENE.render.resolution_x,SCENE.render.resolution_y = 1440,810
    SCENE.render.resolution_percentage = 100
    SCENE.render.image_settings.file_format = "PNG"
    SCENE.view_settings.view_transform = "AgX"
    SCENE.view_settings.look = "AgX - Medium High Contrast"
    SCENE.view_settings.exposure = .12
    if hasattr(SCENE.eevee,"use_gtao"):
        SCENE.eevee.use_gtao = True
    if hasattr(SCENE.eevee,"use_raytracing"):
        SCENE.eevee.use_raytracing = True
    if hasattr(SCENE.eevee,"taa_render_samples"):
        SCENE.eevee.taa_render_samples = 64


def room_visibility(active):
    for key, collection in ROOMS.items():
        collection.hide_viewport = collection.hide_render = key != active
    bpy.context.view_layer.update()


def animate_groups(objects):
    steam = next((obj for obj in objects if name_of(obj)=="steam-plume"),None)
    if steam:
        for obj in objects:
            if name_of(obj)=="steam curl":
                mount(obj,steam)


def bake_static(room, objects, export_collection):
    """Batch rigid geometry by material while keeping the authored objects editable."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    batches = defaultdict(lambda: ([],[],[],[],[]))
    for obj in objects:
        if obj.type not in {"MESH","CURVE","FONT"}:
            continue
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh(preserve_all_data_layers=True,depsgraph=depsgraph)
        if not mesh:
            continue
        try:
            transform = evaluated.matrix_world
            normal_transform = transform.to_3x3().inverted_safe().transposed()
            uv_layer = mesh.uv_layers.active
            corner_normals = mesh.corner_normals
            index_maps = defaultdict(dict)
            for poly in mesh.polygons:
                mat = mesh.materials[poly.material_index] if len(mesh.materials) else None
                verts,faces,uvs,normals,smooth = batches[mat]
                index_map = index_maps[mat]
                indices = []
                for loop in poly.loop_indices:
                    vi = mesh.loops[loop].vertex_index
                    if vi not in index_map:
                        index_map[vi] = len(verts)
                        verts.append(transform @ mesh.vertices[vi].co)
                    indices.append(index_map[vi])
                    uvs.append(uv_layer.data[loop].uv.copy() if uv_layer else (0,0))
                    normals.append((normal_transform @ corner_normals[loop].vector).normalized())
                faces.append(indices)
                smooth.append(poly.use_smooth)
        finally:
            evaluated.to_mesh_clear()
    for mat,(verts,faces,uvs,normals,smooth) in batches.items():
        name = f"{room} / {mat.name if mat else 'unpainted'}"
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        mesh.update()
        if mat:
            mesh.materials.append(mat)
        uv = mesh.uv_layers.new(name="Surface")
        for i, st in enumerate(uvs):
            uv.data[i].uv = st
        for poly, flag in zip(mesh.polygons,smooth):
            poly.use_smooth = flag
        mesh.normals_split_custom_set(normals)
        export_collection.objects.link(bpy.data.objects.new(name,mesh))


def export_rooms():
    folder = REVIEW / "room-exports"
    folder.mkdir(exist_ok=True)
    # Blender can shade from a height texture. glTF needs a tangent-space
    # normal map, so keep the bump links in the editable file and the stills.
    bump_links = []
    for mat in bpy.data.materials:
        if mat.node_tree:
            for link in list(mat.node_tree.links):
                if link.from_node.type == "BUMP" and link.to_socket.name == "Normal":
                    bump_links.append((mat.node_tree,link.from_socket,link.to_socket))
                    mat.node_tree.links.remove(link)
    for room, collection in ROOMS.items():
        room_visibility(room)
        temp = bpy.data.collections.new("Temporary GLB batches")
        SCENE.collection.children.link(temp)
        dynamic = set()
        for obj in collection.objects:
            name = name_of(obj)
            if name.startswith(("actor-","drifting pipal leaf")) or name in {
                "interactive-door","ceiling-fan","moving-shadow","steam-plume",
            }:
                dynamic.add(obj)
                dynamic.update(obj.children_recursive)
        still = [obj for obj in collection.objects if obj not in dynamic and not obj.name.startswith("Studio /")]
        bake_static(room, still, temp)
        bpy.ops.object.select_all(action="DESELECT")
        for obj in (*temp.objects,*dynamic):
            obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(folder/(room+".glb")), export_format="GLB",
                                  use_selection=True, export_apply=True, export_lights=False,
                                  export_cameras=False, export_animations=False, export_image_format="JPEG",
                                  export_meshopt_compression_enable=True)
        for obj in list(temp.objects):
            data = obj.data
            bpy.data.objects.remove(obj,do_unlink=True)
            bpy.data.meshes.remove(data)
        bpy.data.collections.remove(temp)
        print("BUREAU_EXPORT",room,len(dynamic),flush=True)
    for tree,source,target in bump_links:
        tree.links.new(source,target)


for room, collection in ROOMS.items():
    room_visibility(room)
    COLLECTION = collection
    floor_and_wall(room,list(collection.objects))
    objects = list(collection.objects)
    if room == "exterior":
        exterior_details(objects)
    windows_and_doors(room,list(collection.objects))
    stage_details(room,list(collection.objects))
    refine_cast(room,list(collection.objects))
    animate_groups(list(collection.objects))
    room_lighting(room, collection,list(collection.objects))

setup_studio()
room_visibility("exterior")
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(REVIEW/"bureau-world-refined.blend"))

if "--quick" not in sys.argv:
    export_rooms()
for room in ("exterior","reception"):
    room_visibility(room)
    SCENE.render.filepath = str(REVIEW/("after-"+room+".png"))
    bpy.ops.render.render(write_still=True)
