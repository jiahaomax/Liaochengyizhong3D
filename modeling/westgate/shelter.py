"""Offline local occlusion in gate coordinates, stored in linear vertex tint.
Only nearby static geometry contributes. The sun and moving reflections stay live.
"""
from kit import *
from mathutils.bvhtree import BVHTree

def bind():
    objects=[o for c in bpy.data.collections if c.name.split('_')[0] in ('10','11','12','14')
             if c.name!='12_Lettering' for o in c.objects
             if o.type=='MESH' and o.active_material.name not in ('guardWest','guardSouth','redFoil','gold','white')]
    verts=[];faces=[]
    for o in objects:
        mesh=o.data
        offset=len(verts)
        verts.extend([v.co.copy() for v in mesh.vertices])
        faces.extend([tuple(i+offset for i in p.vertices) for p in mesh.polygons])
    tree=BVHTree.FromPolygons(verts,faces)
    count=0
    # A fixed cosine-weighted hemisphere over each surface normal. The lower
    # samples pick up occlusion where e.g. a jamb sits against the sill.
    N=24
    rays=[]
    for i in range(N):
        r=sqrt((i+.5)/N)
        rays.append((r*cos(i*2.399963),r*sin(i*2.399963),sqrt(1-r*r)))
    for o in objects:
        mesh=o.data
        mat=o.active_material.name
        if mat in ('bottle','mossGlaze','ridgeGlaze','drip','jade','celadon','guardWest','guardSouth'):continue
        colors=mesh.color_attributes.get('Tone')
        if colors is None:continue
        num=len(mesh.vertices)
        ao=np.ones(num,np.float32)
        for i,v in enumerate(mesh.vertices):
            if v.co.y<8 or v.co.y>18:continue
            norm=v.normal
            if norm.length_squared<.5:continue
            loc=v.co+norm*.0011
            u=norm.orthogonal().normalized()
            right=norm.cross(u)
            # Close contacts contribute more than nearby roof slopes.
            occlusion=0.
            for a,b,c in rays:
                reach=tree.ray_cast(loc,u*a+right*b+norm*c,1.28)[3]
                if reach!=None:occlusion+=.84*(1-reach/1.28)**2+.16
            ao[i]=1-.84*occlusion/N
            count+=1
        # A single short mesh-edge relaxation reduces sampling noise.
        if len(mesh.edges):
            edges=np.empty(len(mesh.edges)*2,np.int32)
            mesh.edges.foreach_get('vertices',edges)
            src=edges.reshape(-1,2)[:,::-1].ravel()
            avg=np.bincount(edges,ao[src],minlength=num)/np.maximum(1,np.bincount(edges,minlength=num))
            ao=.69*ao+.31*avg
        data=np.empty((num,4),np.float32)
        colors.data.foreach_get('color',data.ravel())
        data[:,:3]*=ao[:,None]
        colors.data.foreach_set('color',data.ravel())
    print('Pavilion BVH',len(faces),'faces,',count,'points,',N,'rays each',flush=True)
