"""西门的米制表面与程序纹理。临时贴图在构建目录内生成，随工程打包。"""
from kit import *
import ware
TX=BUILD/'westgate-textures'
TX.mkdir(exist_ok=True)
styles={
    **ware.styles,
    'ash':('685a52',.66),
    'schoolGold':('ffca6e',.31,.46), 'schoolBronze':('683a15',.51,.28),
    'brick':('cad0d0',.83,0,2.08,.28), 'kerb':('a39d93',.84),
    'cedar':('ba5148',.45), 'jade':('527361',.32), 'celadon':('82a58b',.29),
    'joint':('5c564f',.94), 'plaster':('edece2',.74), 'metal':('262c32',.48,.28),
    'ink':('131c2c',.66), 'blue':('233d70',.55), 'gold':('c0984d',.33,.62),
    'bronze':('94816a',.37,.68), 'vermilion':('cc1a27',.5), 'amber':('f4af38',.61),
    'frame':('4d5254',.36,.47), 'silver':('afbac4',.32,.62), 'white':('f4f3ec',.63),
    'glass':('34494b',.14,.36), 'stripe':('829898',.48), 'seal':('157353',.56),
}
def rgb(s):return np.array([int(s[k:k+2],16) for k in (0,2,4)])/255
def save(name,color,alpha=1,linear=False):
    h,w=color.shape[:2]
    a=np.ones((h,w,4),dtype=np.float32)
    a[:,:,:3]=color if color.ndim==3 else color[:,:,None]
    a[:,:,3]=alpha
    path=TX/(name+'.png')
    # Numeric samples are encoded directly. Interpret colour PNGs as sRGB on reload.
    im=bpy.data.images.new(name,width=w,height=h,alpha=not np.isscalar(alpha),float_buffer=False)
    im.colorspace_settings.name='Non-Color'
    im.pixels.foreach_set(np.clip(a,0,1).ravel())
    im.file_format='PNG'
    im.filepath_raw=str(path)
    im.save()
    bpy.data.images.remove(im)
def noise(rng,n,nx,ny=None):
    ny=ny or nx
    val=rng.standard_normal((ny,nx)).astype(np.float32)
    def idx(size):
        x=np.arange(n)*size/n
        k=x.astype(int)
        u=x-k
        return k,(k+1)%size,(u*u*(3-2*u)).astype(np.float32)
    ix,jx,u=idx(nx);iy,jy,v=idx(ny)
    r=val[:,ix]*(1-u)+val[:,jx]*u
    return r[iy,:]*(1-v[:,None])+r[jy,:]*v[:,None]
def make_stone(m):
    base,r,_,size,strength=styles[m]
    rng=np.random.default_rng(1942+sum(map(ord,m)))
    n=512
    y,x=np.mgrid[0:n,0:n].astype(np.float32)/n
    cloud=sum(noise(rng,n,s)/s**.32 for s in [4,9,18,42,87,178])
    grain=rng.standard_normal((n,n)).astype(np.float32)
    a=noise(rng,n,136);b=noise(rng,n,36)
    height=grain*.30+a*.31+b*.17
    shade=cloud*.043+grain*.055+a*.041
    if m=='brick':
        row=np.floor(y*24).astype(int)
        q=(x*8+(row%2)*.5)%1
        v=(y*24)%1
        dist=np.minimum(np.minimum(q,1-q)*3,np.minimum(v,1-v))
        seam=np.clip((.064-dist)*22,0,1)
        tile=rng.uniform(-.018,.016,(24,8))[row,np.floor(x*8+row%2*.5).astype(int)%8]
        shade=shade*.21-seam*.14+tile
        height=height*.052-seam*.36
    save(m,rgb(base)*np.clip(1+shade[:,:,None],.21,1.56))
    nx=(np.roll(height,1,1)-np.roll(height,-1,1))*.51
    ny=(np.roll(height,1,0)-np.roll(height,-1,0))*.51
    norm=np.stack([nx,ny,np.ones_like(nx)],2)
    norm=norm/np.linalg.norm(norm,axis=2,keepdims=True)
    save(m+'_n',norm*.5+.5,linear=True)
    save(m+'_r',np.clip(r+cloud*.041+grain*.032+shade*.1,.125,1),linear=True)
def texture(name,tree,linear,x,y):
    im=bpy.data.images.load(str(TX/(name+'.png')),check_existing=True)
    im.colorspace_settings.name='Non-Color' if linear else 'sRGB'
    node=tree.nodes.new('ShaderNodeTexImage')
    node.image=im;node.location=x,y
    return node
def apply(mat,m):
    tree=mat.node_tree;bs=tree.nodes['Principled BSDF'];p=bs.inputs
    if m in ('guardWest','guardSouth'):
        p['Alpha'].default_value=.29
        mat.surface_render_method='BLENDED'
    base,r,*args=styles[m]
    p['Base Color'].default_value=(*((rgb(base)+.055)/1.055)**2.4,1)
    mat.diffuse_color=p['Base Color'].default_value
    p['Roughness'].default_value=r
    if args:p['Metallic'].default_value=args[0]
    if len(args)<3:return
    if m in ware.styles:ware.fire(m,noise,save,rgb)
    else:make_stone(m)
    c=texture(m,tree,False,-740,370)
    tree.links.new(c.outputs[0],p['Base Color'])
    norm=tree.nodes.new('ShaderNodeNormalMap');norm.location=(-410,-350)
    norm.inputs[0].default_value=args[2]
    tree.links.new(texture(m+'_n',tree,True,-740,-330).outputs[0],norm.inputs[1])
    tree.links.new(norm.outputs[0],p['Normal'])
    tree.links.new(texture(m+'_r',tree,True,-740,10).outputs[0],p['Roughness'])
def uv_colors(mesh,m,vs,ts,us):
    if len(styles[m])>3 or us:
        uv=mesh.uv_layers.new(name='Metric')
        idx=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',idx)
        if us:
            assert len(us)==len(vs)
            values=np.asarray(us,dtype=np.float32)[idx]
        else:
            # Box project in metres, assigning the same scale across adjacent batches.
            norm=np.empty(len(mesh.polygons)*3,np.float32)
            mesh.polygons.foreach_get('normal',norm)
            a=np.abs(norm.reshape(-1,3)).argmax(axis=1)
            a=np.repeat(a,[len(f.vertices) for f in mesh.polygons])
            v=np.asarray(vs,dtype=np.float32)[idx]
            values=np.stack([np.where(a==0,-v[:,1],v[:,0]),np.where(a==2,v[:,1],v[:,2])],axis=1)/styles[m][3]
        uv.data.foreach_set('uv',np.ascontiguousarray(values,dtype=np.float32).ravel())
    colors=mesh.color_attributes.new(name='Tone',type='BYTE_COLOR',domain='POINT')
    values=np.ones((len(ts),4),np.float32)
    values[:,:3]=np.array(ts,dtype=np.float32).reshape(len(ts),-1)
    colors.data.foreach_set('color',values.ravel())
    mesh.color_attributes.active_color=colors
