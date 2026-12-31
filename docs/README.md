# 校园建模资料索引

[项目首页](../README.md) · [漫游指南](tour.md) · [双站发布与模型压缩](../tools/deploy/README.md) · [移动与视角](tour.md#步行与视角) · [橘白猫建模](../modeling/README.md#步行角色) · [相册](gallery.md) · [修复清单](../polish/README.md)

## 按地点查资料

| 地点 | 已整理的依据 |
| --- | --- |
| 西门 | [保安亭与外墙](../modeling/README.md#西门) · [西门近景](tour.md#西门近景) · [本机题字版](../modeling/README.md#西门本机题字版) · [总装校准](../modeling/README.md#四个工程的总装) |
| 栋梁大道 | [两座门厅、玻璃连廊和楼名朝向](evidence/avenue.md) |
| 筑梦楼 | [三个入口](evidence/east-entry.md) · [楼梯与盥洗区](evidence/hall.md) · [教室排布](evidence/classroom.md) |
| 追梦楼、圆梦楼 | [追梦楼分区](evidence/zhuimeng.md) · [圆梦楼分区](evidence/yuanmeng.md) · [室内影像线索](evidence/indoor-media.md) |
| 行知楼 | [折廊、屋顶与东侧小路](evidence/xingzhi.md) |

## 复原到哪一步了

项目由校友发起，以 2019 年改造后的校园记忆为主，结合 2020、2021 年影像与 2025 年校方示意图。不同年份的场景会有出入，尺寸未经实测。

- [大道门厅](evidence/avenue.md)的方位来自校方相册、入口近照与视频反向对照。可核对转角和台阶，外挑距离、柱距与徽章图案采用示意。
- [追梦楼](evidence/zhuimeng.md)与[圆梦楼](evidence/yuanmeng.md)交叉核对 2025 年两版考场图、[视频及校方照片](evidence/indoor-media.md)。44 间考场按普通教室呈现。门位、尺寸和具体陈设为示意，暂不开放楼梯、跨楼连廊、轿厢与卫生间内部。
- [筑梦楼东门](evidence/east-entry.md)与长廊方向来自校友回忆。匾额留空，等待同向近照。西门“创培学院”和南门“筑梦楼”有分开的参考图。
- [楼梯与盥洗区](evidence/hall.md)及[教室排布](evidence/classroom.md)参考两版考场图。图能说明三、四层的相对位置。低层隔墙、每间尺寸、楼梯走法和设施布置有推定成分。未确认用途的房间不分配班级。办公室只作为 Blender 里的独立样件。

## 改一处细节

| 内容 | 入口文件 |
| --- | --- |
| 校园总图、入口与外墙 | [平面](../web/plan.js) · [转角门厅](../web/outdoor/corner-entries.js) · [教学楼](../web/outdoor/buildings.js) · [南廊](../web/indoor/south-corridors.js) |
| 筑梦楼 Blender 源码 | [建模说明](../modeling/README.md) · [整楼装配](../modeling/build.py) · [构件](../modeling/zhumeng/) |
| 追梦楼与圆梦楼 | [装配](../modeling/wing_build.py) · [分区](../modeling/wings/layout.py) · [构件](../modeling/wings/shapes.py) · [室内地图](../web/indoor/wing-map.js) · [导览牌](../web/indoor/wing-signs.js) |
| 加载、碰撞、机位 | [模型导入](../web/indoor/model.js) · [步行](../web/indoor/walk.js) · [分层漫游](../web/indoor/tour.js) · [校园导航](../web/viewer.js) |
| 核查资料与素材 | [证据记录](evidence/) · [素材登记](assets/README.md) · [第三方说明](../THIRD_PARTY_NOTICES.md) |

用 Node.js 运行 `node --test tests/*.mjs` 校验文件和路径，再执行 `node tools/check-assets.mjs` 核对素材。修改模型时先运行 `node tools/model.mjs`。推荐 Node.js 22 或更高版本。原教学楼验证版本为 Blender 5.3.1，西门及四库总装验证版本为 4.5.9 LTS。

## 一起开发

[共创流程](../CONTRIBUTING.md) · [按区域并行分工](parallel.md) · [教学楼与西门导出](../modeling/README.md) · [素材与署名](assets/README.md)
