"""Blender Z up. Batch small parts by finish within editable collections."""
import bpy, os, math, random
import numpy as np
from pathlib import Path
from math import sin, cos, pi, sqrt, atan2, radians
from mathutils import Vector, Matrix
HOME=Path(__file__).resolve().parent
# 原西门局部米制。保留檐、梁和洞口放样坐标，最后统一转换到校园坐标。
B=dict(x=10.55,y=10.54,width=4.28,depth=6.38,door=(11.12,12.096),eave=2.47,cx=12.69,cy=13.53,peak=7.22)
W=dict(start=-6.4,end=2.25,x=10.68)
BUILD=HOME.parent/'build'
BUILD.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
scene=bpy.context.scene
scene.name='西门 · 传达室与校名墙'
scene.unit_settings.system='METRIC'
random.seed(1942)
rand=random.uniform
def collection(name):
    if name in bpy.data.collections:return bpy.data.collections[name]
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c
def layer(name):
    global group
    group=name
layer('01_Site')
cache={}
def part(m):
    return cache.setdefault((group,m), [[],[],[],[]])
def geo(m,v,f,tint=1.,uv=None):
    vs,fs,ts,us=part(m)
    n=len(vs)
    vs.extend(v)
    fs.extend([tuple(i+n for i in face) for face in f])
    ts.extend(tint if isinstance(tint,list) else [tint]*len(v))
    if uv:us.extend(uv)
cubeF=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
sq=[(-1,-1),(1,-1),(1,1),(-1,1)]
def box(m,x,y,z,a,b,c,t=1.,rot=0,tilt=(0,0)):
    cs,sn=cos(rot),sin(rot)
    v=[]
    for h in [-1,1]:
        for i,j in sq:
            u,w=i*a*.5,j*b*.5
            v.append((x+u*cs-w*sn,y+w*cs+u*sn,z+h*c*.5+tilt[0]*u+tilt[1]*w))
    geo(m,v,cubeF,t)
def slab(m,x1,x2,y1,y2,top,d=.1,t=1.,tilt=(0,0)):
    box(m,(x1+x2)/2,(y1+y2)/2,top-d/2,x2-x1,y2-y1,d,t,tilt=tilt)
Z=Vector((0,0,1))
def basis(a,b):
    axis=(Vector(b)-Vector(a)).normalized()
    u=axis.cross(Z if abs(axis.z)<.98 else Vector((0,1,0))).normalized()
    return u,axis.cross(u)
def rod(m,a,b,r,n=8,t=1.,tip=None,ends=True):
    u,v=basis(a,b)
    dirs=[u*cos(i*2*pi/n)+v*sin(i*2*pi/n) for i in range(n)]
    pts=[tuple(Vector(p)+d*e) for p,e in [(a,r),(b,tip if tip!=None else r)] for d in dirs]
    fs=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    if ends:fs+=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    geo(m,pts,fs,t)
def post(m,x,y,z,h,r,n=16,t=1.):rod(m,(x,y,z),(x,y,z+h),r,n,t)
def ball(m,x,y,z,a,b,c,n=10,t=1.):
    k=n//2
    pts=[(x,y,z-c)]+[(x+a*cos(j*2*pi/n)*sin(i*pi/k),y+b*sin(j*2*pi/n)*sin(i*pi/k),z-c*cos(i*pi/k)) for i in range(1,k) for j in range(n)]+[(x,y,z+c)]
    fs=[]
    for i in range(k):
        for j in range(n):
            p=(i-1)*n+1+j;q=(i-1)*n+1+(j+1)%n
            fs.append((0,q+n,p+n) if i==0 else (p,q,len(pts)-1) if i==k-1 else (p,q,q+n,p+n))
    geo(m,pts,fs,t)
def material(m):
    mat=bpy.data.materials.get(m)
    if mat:return mat
    mat=bpy.data.materials.new(m)
    mat.use_nodes=True
    mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.8
    import finishes
    finishes.apply(mat,m)
    return mat

def flush():
    for (g,m),(vs,fs,ts,us) in cache.items():
        name=g.split('_')[0]+'.'+m
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(vs,[],fs)
        mesh.update()
        if m in ('oxide','brushed','foldSteel','slip','limewash'):
            # Preserve breaks at the ends of extrusions while sharing rounded edges.
            mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype=np.bool_))
            mesh.set_sharp_from_angle(angle=radians(52))
        elif m in ('lacquer','bottle','mossGlaze','ridgeGlaze','drip'):
            # These meshes have separate vertices at cap/fillet boundaries.
            mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype=np.bool_))
        obj=bpy.data.objects.new(name,mesh)
        collection(g).objects.link(obj)
        mesh.materials.append(material(m))
        import finishes
        finishes.uv_colors(mesh,m,vs,ts,us)
    cache.clear()

def booth(include_plaques=True):
    layer('20_NameWall')
    slab('brick',W['x'],W['x']+1.3,W['start'],W['end'],B['eave']-.09,B['eave']-.09)
    import pavilion
    pavilion.masonry(include_plaques)

def ring(x,y,w,d,z,shape=4):
    if shape==4:return [(x+i*w/2,y+j*d/2,z) for i,j in sq]
    return [(x+cos((i+.5)*pi/4)*w/2,y+sin((i+.5)*pi/4)*d/2,z) for i in range(8)]
def roofs():
    layer('11_Jade_eaves')
    for i,(x,y,w,d,z,w2,d2,h,n) in enumerate([
            (B['cx'],13.39,5.64,8.94,B['eave'],4.35,6.65,3.24,4),
            (B['cx'],B['cy'],5.59,5.59,5.18,.18,.18,B['peak'],8),
            (W['x']+.65,-2.075,2.78,10.2,B['eave'],.23,8.47,3.37,4)]):
        if i==2:layer('21_WallRoof')
        import roofs as roofwork
        roofwork.cover(i,ring(x,y,w,d,z,n),ring(x,y,w2,d2,h,n))
        if i==0:
            import pavilion
            pavilion.soffit(x,y,w,d,z)
            layer('11_Jade_eaves')
        elif n==4:
            # A white fluted edge and shadow reveal wrap the brick name wall.
            box('plaster',x,y,z-.08,w,d,.16,.86)
            for side in (-1,1):
                front=x+side*w*.5
                for j in range(143):
                    box('limewash',front,y+(j-71)*d/143,z-.079,.031,d/143-.002,.125,.91 if j%2 else 1.)
                box('pointing',front,y,z-.144,.039,d,.016,.64)
            box('pointing',x,y,z-.169,w-.068,d-.034,.024,.76)
            box('kerb',x,y,.074,1.346,8.678,.159,.72)
            box('limewash',x,y,.159,1.339,8.672,.018,.72)
        else:post('metal',x,y,z-.62,.54,1.68,8)
    layer('11_Jade_eaves')
    post('metal',B['cx'],B['cy'],B['peak'],.31,.064)
