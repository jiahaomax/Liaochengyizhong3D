"""西门题字。将手描的金属正面沿墙面校正，压出倒角和铜侧边。"""
import json
import re
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
import kit as k
from name_paths import PATHS


def rectify(x, y):
    # 以横砖缝估算墙面斜率与近大远小，整行校正，保留每个字自己的高低、字宽和疏密。
    dx = x - 350
    depth = 1 - .000065 * dx
    return Vector((dx / depth, (409 - .044 * dx - y) / depth))


def curve(points, tolerance):
    """按弦高细分；直段只需终点。"""
    start, end = points[0], points[-1]
    span = end - start
    if all(abs(span.cross(p - start)) <= tolerance * span.length for p in points[1:-1]):
        yield end
        return
    left, right = [start], [end]
    while len(points) > 1:
        points = [(a + b) / 2 for a, b in zip(points, points[1:])]
        left.append(points[0])
        right.append(points[-1])
    yield from curve(left, tolerance)
    yield from curve(right[::-1], tolerance)


def outline(path, tolerance):
    ring = []
    for op, args in re.findall(r'([MLQC])([0-9 ]+)', path):
        numbers = iter(map(int, args.split()))
        controls = [rectify(x, y) for x, y in zip(numbers, numbers)]
        if op == 'M':
            ring.extend(controls)
        else:
            ring.extend(curve([ring[-1], *controls], tolerance))
    if len(ring) < 3:
        raise ValueError(f'字面轮廓缺少控制点 {path}')
    if ring[-1] == ring[0]:
        ring.pop()
    # CDT 的多边形内部在有向边的左侧；逆向时会错误填入笔画外面的三角形。
    if sum(a.cross(b) for a, b in zip(ring, ring[1:] + ring[:1])) < 0:
        ring.reverse()
    return ring


def shell(strokes, tolerance):
    # 交叠的笔画取并集，不在交叉处堆叠金属片。空腔的边界与外边界方向相反。
    points, polygons = [], []
    raw_area = 0.
    for stroke in strokes:
        ring = outline(stroke, tolerance)
        polygons.append(list(range(len(points), len(points) + len(ring))))
        points.extend(ring)
        raw_area += sum((a - ring[0]).cross(b - ring[0]) for a, b in zip(ring, ring[1:]))
    vertices, _, faces, _, _, owners = delaunay_2d_cdt(points, [], polygons, 0, .0001, True)
    front = [tuple(f) for f, ink in zip(faces, owners) if ink]
    area = sum((vertices[j] - vertices[i]).cross(vertices[l] - vertices[i]) for i,j,l in front)
    if not 0 < area <= raw_area * 1.001:
        raise ValueError('合并后的金属字面超出原笔画，请检查轮廓方向与交点')
    boundary = set()
    for face in front:
        for a, b in zip(face, face[1:] + face[:1]):
            if (b, a) in boundary:
                boundary.remove((b, a))
            else:
                boundary.add((a, b))
    return vertices, front, sorted(boundary)


def wall(uv, with_badge):
    u, v = uv
    center, width = (-2.68, .00245) if with_badge else (-2.075, .00268)
    return center - (u - 1108) * width, 1.433 + v * .00255


def install(with_badge):
    k.layer('12_School')
    for strokes in PATHS.values():
        vertices, front, edges = shell(strokes, .23)
        # 只在外露边缘做一圈窄倒角。笔尖用单位角平分线，避免锐角处伸出长刺。
        normals = {}
        for a, b in edges:
            dx, dy = (vertices[b] - vertices[a]).normalized()
            for i in (a, b):
                normals.setdefault(i, Vector((0., 0.)))
                normals[i] += Vector((dy, -dx))
        for n in normals.values():
            n.normalize()

        def band(material, levels, cap):
            points, faces, colors = [], list(front) if cap else [], []
            last = None
            for depth, spread, light in levels:
                ring = {}
                for i in (range(len(vertices)) if cap and last is None else normals):
                    uv = vertices[i] + normals[i] * spread if spread else vertices[i]
                    ring[i] = len(points)
                    points.append((k.W['x'] - depth, *wall(uv, with_badge)))
                    # 抛光边向天一侧较明。随笔锋转向，不叠加墙面噪声。
                    facing = normals[i].y if i in normals else 0
                    colors.append(min(1., light + uv.y * .00046 + facing * (.08 if cap else .16)))
                if last:
                    faces.extend((last[b], last[a], ring[a], ring[b]) for a, b in edges)
                last = ring
            k.geo(material, points, faces, colors)

        band('schoolGold', [(.049, 0, .89), (.0455, 1.7, .91)], True)
        band('schoolBronze', [(.0455, 1.7, .93), (.040, 2.8, .81), (.001, 2.8, .49)], False)


def polish():
    """金属折边轻微拱起。字面法线随相邻折边转动，斜视时笔画各自反光。"""
    meshes = k.bpy.data.collections['12_School'].objects
    mesh = next(obj.data for obj in meshes if obj.active_material.name == 'schoolGold')
    outward = [Vector((0., 0., 0.)) for _ in mesh.vertices]
    for face in mesh.polygons:
        if face.normal.x > -.999:
            for i in face.vertices:
                outward[i] += face.normal
    for direction in outward:
        direction.x = 0
        direction.normalize()
    normals = []
    for face in mesh.polygons:
        for i in face.vertices:
            if face.normal.x < -.999:
                normal = Vector((-1., 0., 0.)) + .052 * outward[i]
            else:
                normal = face.normal + .32 * outward[i]
            normals.append(normal.normalized())
    mesh.shade_smooth()
    mesh.normals_split_custom_set(normals)


def write_proxy(file, scale, axis, grade):
    """简模只取通用版字面。校园坐标的高、南两轴量化到毫米，网页无需字库。"""
    rows = []
    for strokes in PATHS.values():
        vertices, faces, _ = shell(strokes, 1.7)
        yz = []
        for v in vertices:
            y, z = wall(v, False)
            yz.extend((round(1000 * (grade + z * scale)), round(1000 * (axis - y * scale))))
        rows.append(json.dumps([yz, [i for f in faces for i in f]], separators=(',', ':')))
    data = '// 由 node tools/model.mjs westgate 生成。每字为 [高南坐标毫米, 三角索引]。\n'
    data += 'const westGateLetters=[\n' + ',\n'.join(rows) + '\n];\n'
    file.write_bytes(data.encode('utf8'))
