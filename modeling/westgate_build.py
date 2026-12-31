"""node tools/model.mjs westgate · 西门位于三栋楼所在的校园坐标系。"""
import hashlib
import json
from pathlib import Path
import sys
import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'westgate'))
import kit as k
import rafters
import plaques
import school_name
import shelter

LOCAL = '--local' in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else False
DEST = k.BUILD / 'local' if LOCAL else HERE.parent / 'web' / 'assets' / 'westgate'
DEST.mkdir(parents=True, exist_ok=True)
# 对齐西门路面、两侧边界和原有路桩。来自照片的视觉估算，非测量值。
SCALE = 1.14
WEST, AXIS, GRADE = -47.15, 6.17, .042
WALL_SHIFT = .85
NORTH_END, SOUTH_END = -21, 19.66
X_N, X_S = -46, -44.97

def place():
    # 原有放样以东、北、上为正，glTF 导出器将其转换为东、上、南。
    for collection in list(bpy.data.collections):
        shift = WALL_SHIFT if collection.name in ('20_NameWall','21_WallRoof','12_School') else 0
        for obj in collection.objects:
            obj.scale *= SCALE
            obj.location = (WEST-k.B['x']*SCALE, -AXIS-shift, GRADE)
    bpy.context.view_layer.update()

def perimeter(x, start, end, spans):
    """与原围墙夹接，转角柱、石脚、压顶和分段灰缝。输入为校园 x,z。"""
    k.layer('22_Perimeter')
    length = abs(end-start)
    mid = -(start+end)/2
    k.box('kerb',x,mid,.15,.42,length,.39,.87)
    k.box('pointing',x,mid,.35,.39,length,.05,.87)
    k.box('plaster',x,mid,1.125,.312,length,1.54,.85)
    for height, width, depth, mat, tone in [
        (1.833,.348,.05,'limewash',.7),(1.887,.411,.059,'pointing',.71),
        (1.941,.462,.064,'limewash',.94),(1.996,.475,.061,'kerb',.94)]:
        k.box(mat,x,mid,height,width,length,depth,tone)
    for i in range(spans+1):
        y = -start-(end-start)*i/spans
        for height, side, depth, mat in [(.215,.54,.47,'kerb'),(1.214,.446,1.55,'limewash'),
            (1.947,.508,.086,'pointing'),(2.028,.564,.092,'limewash'),(2.103,.59,.063,'kerb')]:
            k.box(mat,x,y,height,side,side,depth)
    for i in range(spans):
        y = -start-(end-start)*(i+.5)/spans
        for side in (-1,1):
            k.box('limewash',x+side*.154,y,1.101,.022,length/spans-.66,1.245,.89)

def build():
    k.booth(include_plaques=not LOCAL)
    k.roofs()
    if LOCAL:
        import local_art
        count = local_art.install()
    else:
        count = sum(map(len,plaques.ROWS))
    school_name.install(with_badge=LOCAL)
    rafters.facade()
    rafters.rafters()
    k.flush()
    school_name.polish()
    shelter.bind()
    place()
    north = AXIS-(k.B['y']+k.B['depth'])*SCALE
    south = AXIS+WALL_SHIFT-k.W['start']*SCALE
    perimeter(X_N,NORTH_END,north+.08,3)
    perimeter(X_S,south-.08,SOUTH_END,2)
    # 校名墙较薄，折回到原围墙的收头柱。
    k.box('plaster',-45.45,-south,.96,1.08,.38,1.965)
    k.box('kerb',-45.45,-south,1.985,1.12,.46,.091)
    k.box('kerb',-45.45,-south,.15,1.12,.44,.39)
    k.flush()
    bpy.context.view_layer.update()
    # 不引用原工程目录，所有使用中的程序纹理随本地 .blend 打包。
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.overlay.show_overlays=False
                view.shading.color_type='MATERIAL'
                view.region_3d.view_location=(-45,0,3)
                view.region_3d.view_distance=34
                view.region_3d.view_rotation=k.Vector((1,-.29,-.24)).to_track_quat('-Z','Y')
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(k.BUILD / 'westgate.blend'),compress=True)
    path = k.BUILD / 'westgate.glb'
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_animations=False,
        export_yup=True,export_vertex_color='ACTIVE',export_image_format='WEBP',export_image_quality=88)
    binary=path.read_bytes()
    meta=dict(schema=1,id='westgate',name='西门',bytes=len(binary),sha256=hashlib.sha256(binary).hexdigest(),
              scale=SCALE,grade=GRADE,
              booth=[WEST,WEST+k.B['width']*SCALE,north,AXIS-k.B['y']*SCALE],
              wall=[WEST+(k.W['x']-k.B['x'])*SCALE,WEST+(k.W['x']+1.3-k.B['x'])*SCALE,
                    AXIS+WALL_SHIFT-k.W['end']*SCALE,south],
              returns=[[X_N,NORTH_END,north],[X_S,south,SOUTH_END]],
              plaques=count)
    if LOCAL:
        meta['localArtwork'] = True
    else:
        school_name.write_proxy(HERE.parent / 'web/outdoor/west-letters.js',
                                SCALE, AXIS + WALL_SHIFT, GRADE)
    for key in ('booth','wall'):
        meta[key]=[round(x,4) for x in meta[key]]
    meta['returns']=[[round(x,4) for x in edge] for edge in meta['returns']]
    path.replace(DEST/'westgate.glb')
    (DEST/'manifest.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n', encoding='utf8')
    print('westgate.glb',len(binary),'bytes',meta['sha256'])

build()
