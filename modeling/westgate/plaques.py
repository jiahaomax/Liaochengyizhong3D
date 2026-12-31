"""西门通用版高校牌墙。只排本地字体和几何纹饰，不读取照片、校徽或题字文件。
清华金牌在主排上层，具体列位和其余高校的文字、排布为示意。
"""
from kit import *
from functools import lru_cache

# 从北到南，站在门外朝东看时自左向右。最后两块挂在高窗前。
# 高校、牌文、基材、标题色、牌文色、版式。
ROWS = [
    [('天津大学','优质生源基地','oldBrass','etch','etch',1),
     ('南京大学','优秀生源基地','patina','ivory','ivory',2),
     ('武汉大学','优质生源基地','brushed','sealBlue','etch',0),
     ('北京航空航天大学','优质生源基地','blue','ivory','ivory',3),
     ('西安交通大学','优秀生源基地','copper','ivory','ivory',1),
     ('山东大学','优秀生源基地','patina','ivory','ivory',2),
     ('清华大学','2020年生源中学','polished','etch','etch',4),
     ('同济大学','优秀生源基地','brushed','etch','etch',0)],
    [('北京大学','博雅人才共育基地','white','maroon','etch',1),
     ('中国人民大学','优质生源基地','brushed','maroon','etch',0),
     ('中国科学技术大学','优质生源基地','patina','ivory','ivory',2),
     ('中国农业大学','优秀生源基地','oxide','ivory','ivory',3),
     ('哈尔滨工业大学','优秀生源基地','brushed','maroon','maroon',0),
     ('复旦大学','优质生源基地','brushed','sealBlue','etch',2),
     ('西北工业大学','优秀生源基地','wine','foil','foil',1),
     ('厦门大学','优质生源基地','patina','ivory','ivory',0)],
    [('东南大学','优秀生源基地','oxide','ivory','foil',2),
     ('华中科技大学','优质生源基地','oxide','foil','ivory',0),
     ('重庆大学','优秀生源基地','oldBrass','etch','etch',1),
     ('北京师范大学','优质生源基地','white','sealBlue','etch',0),
     ('四川大学','优质生源地','oldBrass','maroon','etch',2),
     ('大连理工大学','优质生源基地','brushed','sealBlue','etch',3),
     ('中国石油大学（华东）','优秀生源基地','oxide','ivory','foil',3)],
    [('中南大学','优质生源基地','polished','etch','etch',3),
     ('南开大学','优秀生源基地','white','maroon','etch',3)]
]
EDGES = [[73,129,185,235,301,364,427,496,563],
         [77,131,189,245,307,373,440,508,570],
         [78,134,189,252,313,379,456,560]]


@lru_cache(None)
def font_path(brush):
    custom = os.environ.get('WESTGATE_FONT')
    if custom:
        path = Path(custom).expanduser()
        if not path.is_file():
            raise FileNotFoundError('WESTGATE_FONT 指定的字体不存在 ' + str(path))
        return str(path.resolve())
    folder = Path(os.environ.get('WINDIR', 'C:/Windows'))/'Fonts'
    for path in [folder/('simkai.ttf' if brush else 'simhei.ttf'), folder/'msyh.ttc',
                 Path('/System/Library/Fonts/STHeiti Medium.ttc'),
                 Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc')]:
        if path.is_file():
            return str(path)
    raise FileNotFoundError('请将 WESTGATE_FONT 设为本机支持简体中文的字体文件路径')


@lru_cache(None)
def glyphs(text, brush, raised):
    # 小牌只输出正面。一段文字只建一次网格，并与相同材质的其他文字合批。
    font = bpy.data.fonts.load(font_path(brush), check_existing=True)
    curve = bpy.data.curves.new('Inscription','FONT')
    curve.font = font
    curve.body = text
    curve.resolution_u = 4 if raised else 2
    curve.space_character = 1.065
    curve.extrude = .02 if raised else 0
    ob = bpy.data.objects.new('Inscription',curve)
    scene.collection.objects.link(ob)
    try:
        bpy.context.view_layer.update()
        mesh = ob.to_mesh()
        verts = np.asarray([tuple(v.co) for v in mesh.vertices])
        faces = [tuple(f.vertices) for f in mesh.polygons if f.normal.z > -.5]
        if not faces or np.ptp(verts[:,:2],axis=0).min() <= 0:
            raise ValueError('无法生成中文铭牌，请更换 WESTGATE_FONT ' + text)
        verts -= verts.min(axis=0)
        verts /= np.maximum(verts.max(axis=0), 1e-10)
        return verts.T, faces
    finally:
        ob.to_mesh_clear()
        bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.curves.remove(curve)
        if not font.users:
            bpy.data.fonts.remove(font)


def inscription(text, material, x, y, z, w, h, brush=False, depth=0):
    (u,v,d), faces = glyphs(text,brush,depth>0)
    points = np.column_stack((x-d*depth, y-(u-.5)*w, z+(v-.5)*h))
    tint = (.43+.72*d).tolist() if depth else 1.
    geo(material,points.tolist(),faces,tint)


def mount(item, center, z, w, h, d, index):
    from pavilion import fillet
    name,caption,m,title,legend,style = item
    origin = B['x']-d
    n = Vector((-1,0,0))
    right = Vector((0,-1,0))

    def panel(mat,depth,width,height,thick,t=1.,b=.001):
        fillet(mat,Vector((origin-depth,center,z)),right,n,width,height,thick,b,t,.58)

    layer('12_Awards')
    panel('gasket',-.01,w-.018,h-.019,d,.68,.002)
    frame = 'oxblood' if m in ('brushed','white') and index%3 else 'oldBrass' if m in ('wine','copper','patina') else m
    panel(frame,0,w,h,.015,.94,.0036)
    panel(m,.0024,w-.016,h-.016,.005,1. if index<23 else 1.24,.002)
    if style in (1,3,4):
        panel('foil' if m in ('wine','blue','oldBrass') else title,.0029,w-.031,h-.031,.002)
        panel(m,.0034,w-.035,h-.035,.002)
    x = origin-.0054
    for i in (-1,1):
        for j in (-1,1):
            anchor = Vector((x+.0026,center+i*(w*.5-.025),z+j*(h*.5-.025)))
            rod('foil' if style in (1,3) else 'brushed',anchor,anchor+n*.004,.0034,8,.85)
    if style in (0,2,4):
        for e in (-1,1):
            box(title,x,center+e*w*.193,z,.001,w*.322,.002)
        box(title,x,center,z,.001,.007,.007)
    layer('12_Lettering')
    width = min(w*.79,h*.2*len(name))
    inscription(name,title,x,center,z+h*.164,width,min(h*.204,width/len(name)),style!=3)
    width = min(w*.775,h*.153*len(caption))
    inscription(caption,legend,x,center,z-h*.148,width,min(h*.15,width/(6 if style==4 else len(caption))))


def install():
    rng = random.Random(3682)
    assert len({item[0] for row in ROWS for item in row}) == 25
    for i,stations in enumerate(EDGES):
        assert len(stations)-1 == len(ROWS[i])
        for k,(a,b) in enumerate(zip(stations,stations[1:])):
            top = 1.809-i*.352
            h = (.535 if k==6 else .428) if i==2 and k>=5 else rng.uniform(.306,.333)
            w = (b-a)*.00642-.008
            c = 16.606-((a+b)*.5-73)*.00642
            mount(ROWS[i][k],c,top-h*.5,w,h,rng.uniform(.033,.048),8*i+k)
    for i,(c,w) in enumerate([(16.06,.41),(14.81,.459)]):
        mount(ROWS[3][i],c,2.012,w,.387,.03,23+i)
    layer('12_Awards')
