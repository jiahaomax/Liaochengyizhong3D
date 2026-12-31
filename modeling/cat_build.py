"""老校区橘白猫。Blender 米制、+Y 向前，父子节点的原点就是关节。"""
from pathlib import Path
from math import pi, tau, sin, cos, exp
import hashlib
import json

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
BUILD = HERE / 'build'
DEST = HERE.parent / 'web/assets/cat'
for folder in (BUILD, DEST):
    folder.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.name = '西门 · 橘白猫'
scene.unit_settings.system = 'METRIC'
mat = bpy.data.materials.new('Tabby')
mat.use_nodes = True
nodes = mat.node_tree.nodes
fur = nodes.new('ShaderNodeVertexColor')
fur.layer_name = 'Coat'
bsdf = nodes.get('Principled BSDF')
bsdf.inputs['Roughness'].default_value = .78
mat.node_tree.links.new(fur.outputs['Color'], bsdf.inputs['Base Color'])


def rgb(code):
    return Vector(tuple(n / 255 for n in bytes.fromhex(code)))


white, cream, orange, rust, ginger, dark = map(rgb, (
    'fff8e9', 'ffe4bd', 'ea903d', '9b481f', 'ce6423', '432125'))
pink, rose, teal, jade, gold = map(rgb, ('f49686', 'b95451', '14736a', '46b19e', 'fac347'))


def smooth(t):
    t = min(1., max(0., t))
    return t*t*(3-2*t)


class Part:
    def __init__(self, name, origin, parent=None):
        self.origin = Vector(origin)
        self.verts, self.faces, self.colors = [], [], []
        self.name, self.parent = name, parent
        parts.append(self)

    def rings(self, rings, paint):
        """截面逆时针排列。极点只保存一次，缝合相邻环。"""
        last = []
        for ring in rings:
            this = []
            for p in ring:
                this.append(len(self.verts))
                self.verts.append(p - self.origin)
                self.colors.append(paint(*p) if callable(paint) else paint)
            if last:
                n = max(len(last), len(this))
                for j in range(n):
                    a, b = last[j % len(last)], last[(j+1) % len(last)]
                    c, d = this[(j+1) % len(this)], this[j % len(this)]
                    self.faces.append(tuple(dict.fromkeys((a,b,c,d))))
            last = this

    def oval(self, center, scale, paint, sides=16, rows=10, axis=(0,0,1), shape=None):
        origin = Vector(center)
        q = Vector((0,0,1)).rotation_difference(Vector(axis).normalized())
        def ring(i):
            phi = pi * (i/rows-.5)
            for j in range(1 if i in (0,rows) else sides):
                u = tau*j/sides
                point = Vector((scale[0]*cos(phi)*cos(u),scale[1]*cos(phi)*sin(u),scale[2]*sin(phi)))
                yield origin + q @ (shape(point) if shape else point)
        self.rings((ring(i) for i in range(rows+1)), paint)

    def spindle(self, a, b, radius, paint, sides=12):
        a, b = Vector(a), Vector(b)
        self.oval((a+b)*.5, (radius,radius,(a-b).length*.5),paint,sides,8,b-a)

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        mesh.shade_smooth()
        color = mesh.color_attributes.new(name='Coat', type='BYTE_COLOR', domain='POINT')
        for value, tone in zip(color.data, self.colors):
            value.color_srgb = (*tone,1.)
        mesh.color_attributes.active_color = color
        mesh.materials.append(mat)
        self.obj = bpy.data.objects.new(self.name, mesh)
        scene.collection.objects.link(self.obj)
        if self.parent:
            self.obj.parent = self.parent.obj
            self.obj.location = self.origin - self.parent.origin
        else:
            self.obj.location = self.origin


parts = []
body = Part('body', (0,0,.229))


def saddle(x, y, z):
    # 脊背深色，腹部白绒，条纹向腹侧逐渐变尖。
    t = z - .217
    tone = orange.lerp(ginger, smooth(t*6))
    stripe = cos(89*y + 34*abs(x) + 1.3*sin(28*y) + .4*sin(64*x))
    band = smooth((stripe-.24)*2.1)*smooth((t+.022)*14)
    tone = tone.lerp(rust, max(.84*band, .53*exp(-(x/.016)**2)*smooth(t*9)))
    return tone.lerp(white, smooth((.194-z+.012*sin(28*y)+.067*smooth((y-.106)*19))*24))


def waist(p):
    x, y, z = p
    return Vector((x*(1-.13*exp(-((y+.012)/.07)**2)), y, z+.014*cos(y*18)))


body.oval((0,0,.227), (.113,.251,.114), saddle, 64, 26, shape=waist)
body.oval((0,.163,.246), (.098,.094,.117), saddle, 32, 20, (.0,.28,1))
body.oval((0,.201,.229), (.073,.063,.10), white, 20, 12, (.0,.25,1))
head = Part('head', (0,.18,.299), body)


def mask(x, y, z):
    # 橘色额纹与鼻梁白焰，左右花色略有不同。
    t = z-.342
    edge = abs(x+.006)-.025 + t*.52
    front = smooth((y-.223)*26)
    bib = max(smooth((-t-.031)*42), front*smooth(-edge*100))
    stripes = cos(x*142 + (y-.238)*24 + sin(t*53))
    mark = max(smooth((stripes-.29)*2.0)*smooth((t-.023)*27),
               smooth((cos((t+.4*y)*148)-.1)*2)*smooth((abs(x)-.086)*75))
    return orange.lerp(rust,.76*mark).lerp(white,bib)


def cheek(p):
    x,y,z = p
    return Vector((x*(1.06-.14*z/.112),y,z))


head.oval((0,.232,.343), (.119,.108,.109), mask, 56, 32, shape=cheek)
for sign in (-1,1):
    s = sign
    ear = Part('earL' if s<0 else 'earR', (s*.077,.217,.405),head)
    # 外耳沿弧线收尖，内侧另铺粉色耳廓。
    def auricle(inner):
        for i in range(9):
            t = i/8
            x = s*(.073+.036*t)
            y = .22-.018*t+(.026*(1.-t)+.007 if inner else 0.)
            z = .394+.113*t if not inner else .416+.074*t
            w = (.065 if not inner else .042)*(1-t)**.78
            for_ring = 1 if i==8 else 18
            yield [Vector((x+w*cos(tau*j/for_ring), y+w*.47*sin(tau*j/for_ring),z)) for j in range(for_ring)]
    ear.rings(auricle(False), lambda x,y,z: ginger.lerp(rust,smooth((z-.435)*15)))
    ear.rings(auricle(True), lambda x,y,z: pink.lerp(rose,smooth((z-.444)*17)))
    head.oval((s*.033,.322,.313), (.046,.032,.031),white,20,12)
    # 眼睑、虹膜、瞳仁、角膜亮点共用眨眼轴。
    eye = Part('eyeL' if s<0 else 'eyeR', (s*.056,.327,.359),head)
    for dx,dy,dz,rx,ry,rz,col in [
            (0,-.004,.002,.029,.014,.028,dark),
            (0,0,0,.024,.013,.024,rgb('86a94b')),
            (-.002,.005,.001,.015,.011,.022,rgb('192824')),
            (-.008,.015,.011,.006,.0035,.006,white),
            (.006,.016,-.007,.0025,.002,.0025,white)]:
        eye.oval((s*.056+dx,.327+dy,dz+.359),(rx,ry,rz),col,16,10)
    for j in range(3):
        z=.315-.007*j
        head.spindle((s*.042,.346,z),(s*(.159-.007*j),.344-.012*j,z+.017-.018*j),.00104,white,6)
        head.oval((s*(.042+.006*(j%2)),.353,z),(.0019,.0015,.0017),rust,7,5)
    head.spindle((0,.35,.31),(s*.013,.351,.302),.0015,dark,6)
head.oval((0,.322,.293),(.029,.024,.016),white)
head.oval((0,.352,.323),(.015,.009,.010),rose,18,10,
          shape=lambda p:Vector((p.x*(1+p.z*49),p.y,p.z)))
head.oval((0,.358,.326),(.009,.003,.0035),pink,12,6)
# 湖绿织带、包边与黄铜铃铛。背后也能看见项圈。
for z,r,w,col in [(.292,.101,.025,teal),(.278,.101,.008,jade),(.305,.099,.008,jade)]:
    body.oval((0,.166,z),(r,r,w),col,32,10,(0,.36,1))
body.oval((0,.269,.241),(.021,.021,.022),gold,20,12)
body.spindle((-.014,.285,.24),(.014,.285,.24),.0025,rust)
body.oval((0,.289,.236),(.004,.003,.004),dark,10,6)

# 四肢的静置轴朝下，网页按地面高度和落脚点求两段关节角。
leg_length = .107
for s in (-1,1):
    for front in (True,False):
        suffix = ('F' if front else 'H') + ('L' if s<0 else 'R')
        x, y = s*.064, (.151 if front else -.154)
        hip = Vector((x,y,.223))
        knee = hip-Vector((0,0,leg_length))
        ankle = knee-Vector((0,0,leg_length))
        thigh = Part('hip'+suffix,hip,body)
        shank = Part('shin'+suffix,knee,thigh)
        paw = Part('paw'+suffix,ankle,shank)
        def coat(x,y,z):
            return orange.lerp(rust, .68*smooth((cos(139*z+13*x)-.3)*2))
        thigh.oval((x,y,.194),(.046,.054 if front else .066,.095),coat,20,18)
        thigh.spindle(hip,knee-Vector((0,0,.023)),.040,coat)
        shank.oval((x,y,knee.z-.042),(.033,.034,.070),lambda x,y,z:
                   coat(x,y,z).lerp(white,smooth((.069-z)*80)),18,14)
        paw.oval((x,y+.011,ankle.z-.005),(.037,.046,.024),white)
        for toe in (-1,0,1):
            paw.oval((x+.018*toe,y+.037-.006*abs(toe),ankle.z-.012),(.015,.023,.016),cream.lerp(white,.8),10,7)

# 尾根向后，越过臀部后向侧面翘起。各节有重叠，转动时不露缝。
tail = [(.00,-.185,.244),(.00,-.25,.251),(.01,-.302,.278),(.025,-.341,.327),
        (.04,-.36,.382),(.06,-.373,.434),(.093,-.371,.476),(.136,-.354,.493),
        (.173,-.325,.479),(.19,-.299,.445)]
parent = body
for i,(a,b) in enumerate(zip(tail,tail[1:])):
    joint = Part('tail'+str(i),a,parent)
    a,b = Vector(a),Vector(b)
    r = .030 + .007*sin(pi*i/9) - .005*(i/9)**3
    def ringed(x,y,z):
        u = (Vector((x,y,z))-a).dot(b-a)/(b-a).length_squared
        t = i + u
        tone = orange.lerp(rust,.9*smooth(.5+1.5*cos(t*pi*1.36)))
        return tone.lerp(white,smooth((t-7.36)*3))
    # 圆截面沿尾轴扫掠，两端各用半球封口，摇尾时保持相邻关节相接。
    axis = (b-a).normalized()
    u = axis.cross(Vector((1,0,0))).normalized()
    v = axis.cross(u)
    sections = []
    for center, angles in ((a,range(-4,1)), (b,range(5))):
        for j in angles:
            centerline = center + axis * (r*sin(j*pi/8))
            sections.append([centerline + (u*cos(tau*i/16)+v*sin(tau*i/16))*r*cos(j*pi/8)
                             for i in range(1 if abs(j)==4 else 16)])
    joint.rings(sections, ringed)
    parent = joint

for part in parts:
    part.finish()
scene.camera = None
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.shading.type = 'SOLID'
            space.shading.color_type = 'VERTEX'
            space.overlay.show_overlays = False
            space.region_3d.view_location = (0,0,.25)
            space.region_3d.view_distance = 1.24
            space.region_3d.view_rotation = Vector((-.61,-1,-.39)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/'cat.blend'),compress=True)
out = DEST/'cat.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=False,
                          export_yup=True,export_vertex_color='ACTIVE',export_texcoords=False)
blob = out.read_bytes()
meta = dict(schema=1,id='cat',name='橘白猫',bytes=len(blob),sha256=hashlib.sha256(blob).hexdigest(),
            legLength=leg_length,tailJoints=len(tail)-1)
(DEST/'manifest.json').write_bytes((json.dumps(meta,ensure_ascii=False,indent=2)+'\n').encode())
print('cat.glb',len(blob),'bytes')
