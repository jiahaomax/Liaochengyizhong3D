"""从各自的可编辑工程链接西门和三座教学楼，坐标由 tools/model.mjs 传入。"""
import json
from pathlib import Path
import sys

import bpy
from mathutils import Vector

BUILD = Path(__file__).resolve().parent / 'build'
NAMES = {'westgate': '西门', 'yuanmeng': '圆梦楼', 'zhuimeng': '追梦楼', 'zhumeng': '筑梦楼'}


def link_building(scene, key, x, z):
    path = BUILD / (key + '.blend')
    # 先只读取各库的集合树。办公室样件与工作灯光留在原工程。
    with bpy.data.libraries.load(str(path), link=True) as (source, linked):
        linked.collections = [name for name in source.collections if not name.startswith(('90 ·', '91 ·'))]
    children = {child for parent in linked.collections for child in parent.children}
    roots = [c for c in linked.collections if c not in children and not c.hide_viewport and not c.hide_render
             and any(o.type == 'MESH' for o in c.all_objects)]
    if not roots:
        raise ValueError(f'{path} 没有可见的网格集合')

    # 总装与源工程同目录。保留原集合层级，避免将各层子集合重复实例化。
    group = bpy.data.collections.new(NAMES[key])
    scene.collection.children.link(group)
    origin = bpy.data.objects.new(key, None)
    origin.location = (x, -z, 0)
    group.objects.link(origin)
    for coll in sorted(roots, key=lambda c: c.name):
        instance = bpy.data.objects.new(f'{NAMES[key]} · {coll.name}', None)
        instance.instance_type = 'COLLECTION'
        instance.instance_collection = coll
        instance.parent = origin
        group.objects.link(instance)
    print(f'{path.name} · 原点 {(x, -z, 0)} · {len(roots)} 组')


def assemble(anchors):
    missing = [key for key in NAMES if not (BUILD / (key + '.blend')).is_file()]
    if missing:
        raise FileNotFoundError('缺少建模工程，请先运行 node tools/model.mjs ' + ' '.join(missing))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.name = '西门与教学区 · 联动校准'
    scene.unit_settings.system = 'METRIC'
    for key in NAMES:
        link_building(scene, key, *anchors[key])

    # 总装用于核对相邻位置。西门网格已经处于校园坐标系，不再单独放大。
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                view = area.spaces.active
                view.overlay.show_overlays = False
                view.shading.color_type = 'VERTEX'
                view.shading.show_cavity = True
                view.region_3d.view_location = Vector((7, -51, 6))
                view.region_3d.view_distance = 180
                view.region_3d.view_rotation = Vector((.6, 1, -1.9)).to_track_quat('-Z', 'Y')
    # 加载新库会重新解析已有路径，因此等全部链接完成再改成相对路径。
    for library in bpy.data.libraries:
        library.filepath = '//' + Path(library.filepath).name
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD / 'campus.blend'), relative_remap=False, compress=True)


if __name__ == '__main__':
    assemble(json.loads(sys.argv[-1]))
