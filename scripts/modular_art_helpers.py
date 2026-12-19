"""Local mesh builders avoid repeated full-scene operator updates while keeping bevels."""
import bmesh
def mesh_object(name,vertices,faces,at,mat,parent,smooth=False):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);props.objects.link(obj);obj.parent=parent;obj.location=at;mesh.materials.append(mat)
    uv=mesh.uv_layers.new(name='Material coordinates')
    for poly in mesh.polygons:
        poly.use_smooth=smooth
        axis=max(range(3),key=lambda i:abs(poly.normal[i]));axes=[i for i in range(3) if i!=axis]
        for index in poly.loop_indices:
            point=mesh.vertices[mesh.loops[index].vertex_index].co
            uv.data[index].uv=((point[axes[0]]+at[axes[0]])*.25,(point[axes[1]]+at[axes[1]])*.25)
    return obj
def box(name,at,size,mat,parent,bevel=.014):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        for i in range(3):v.co[i]*=size[i]
    if bevel>0:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bevel,min(size)*.3),segments=3,affect='EDGES',clamp_overlap=True)
    bm.normal_update();bm.verts.ensure_lookup_table();bm.verts.index_update()
    vertices=[tuple(v.co) for v in bm.verts];faces=[[v.index for v in f.verts] for f in bm.faces]
    bm.free();return mesh_object(name,vertices,faces,at,mat,parent)
def rod(name,a,b,r,mat,parent):
    a,b=Vector(a),Vector(b);length=(b-a).length;n=16
    vertices=[(r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n),z) for z in [-length/2,length/2] for i in range(n)]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    obj=mesh_object(name,vertices,faces,(a+b)/2,mat,parent);obj.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return obj
def ball(name,at,scale,mat,parent):
    n,m=16,8
    vertices=[(scale[0]*math.sin(j*math.pi/m)*math.cos(i*math.tau/n),scale[1]*math.sin(j*math.pi/m)*math.sin(i*math.tau/n),scale[2]*math.cos(j*math.pi/m)) for j in range(m+1) for i in range(n)]
    faces=[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(m) for i in range(n)]
    return mesh_object(name,vertices,faces,at,mat,parent,True)
