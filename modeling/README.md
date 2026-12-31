# 双街老校区教学楼建模

本目录的 Python 脚本生成 Blender 工程。修改公共几何或布局后可以在本地重建。网页从同一次构建读取几何与碰撞数据。

## 重建

安装 Blender，进入仓库根目录。macOS 默认查找 `/Applications/Blender.app`，其他位置可将环境变量 `BLENDER_BIN` 设为 Blender 可执行文件的完整路径，也可以将 `blender` 加入 PATH。测试版本为 Blender 5.3.1。

```sh
node tools/model.mjs
node --test tests/*.mjs
node build.mjs
```

运行前将手工编辑的工程另存。默认构建三栋楼、西门和步行角色。如只调两栋，运行 `node tools/model.mjs zhuimeng yuanmeng`。每个名称对应一组工程、GLB 与清单，下面以筑梦楼为例。

| 文件 | 用途 |
| --- | --- |
| `modeling/build/zhumeng.blend` | 本地可编辑工程，按四层和部件分集合。相同构件使用关联副本，可在编辑模式统一修改。若只改一间，先将网格设为单用户。 |
| `web/assets/zhumeng/zhumeng.glb` | 网页模型，包含顶点色、法线和重复实例。主材质由网页按网格名赋予。 |
| `web/assets/zhumeng/manifest.json` | 米制标高、房间相对位置、构件实例、碰撞盒和 GLB 摘要。与 GLB 一同更新。 |

修改 .blend 的结果不会自动写回 Python 或清单。提交可复用的改动时同步修改生成脚本并重建。筑梦楼西门、南门的室外台阶与绿瓦檐仍由 [buildings.js](../web/outdoor/buildings.js) 绘制。近距离开门、陈设开关、板书与光照也在网页端完成。单独查看 Blender 时可在大纲视图关掉上层和屋面检查室内，打开隐藏的 90 集合可检查位置未定的办公室。

## 筑梦楼的坐标与构件

- 以筑梦楼西北角为局部原点，网页坐标 X 向东、Y 向上、Z 向南。导入 Blender 时映射成 `(x, -z, y)`。校园锚点取自 [sitePlan.build](../web/plan.js)。
- 建筑外轮廓暂定 71 × 19.3 米，首层地面高 1.10 米，层高 3.72 米。走廊在局部 Z 的 8.0 至 11.3 米之间。这些数字只用于复原估算。
- [build.py](build.py) 按楼层、南北排和开间决定各构件是否生成。房间局部 Z 从走廊指向外窗，北排整体绕竖轴转半圈。校方考场图中的留白不作为功能标注。
- [shell.py](zhumeng/shell.py) 控制门洞、墙体、屋面和材质分区。[study.py](zhumeng/study.py) 负责教室和办公室样件。[facilities.py](zhumeng/facilities.py) 负责两段楼梯与盥洗设施。修改课桌排距时同步调整 [classroom.js](../web/indoor/classroom.js) 里的投影。
- [geometry.py](geometry.py) 汇总相同材质的网格。阻挡行走的实体使用 `solid=True` 或明确添加 `block`。灯管、门楣和高窗无需设置地面阻挡。
- 三栋楼都调用 `shell.room_frame`。教室门扇的玻璃和五金由 `classroom_door` 生成，外观[暂作示意](../docs/evidence/classroom.md)。调整锁板或玻璃压条时，同步更新 [model.js](../web/indoor/model.js) 中木纹材质的阴影范围，再运行 `node --test tests/indoor-light.mjs tests/indoor-clearance.mjs` 检查开间两端、玻璃封边和前后门通行。
- 教学楼读取扁平节点、未压缩三角形、顶点色和常规实例变换。西门另有带内嵌贴图的材质路径。新格式需要同步加载器和测试。

教室挂钟和两只音箱单独复用网格。`study.wall_equipment` 按房间的 Z 缩放量定位各自的中心，挂件本身按 `[sx, sy, sy]` 缩放，让表盘和扬声器在不同开间保持圆形。调整局部 Z 坐标 6.52、0.751、7.249 或安装高度时，同步修改 [classroom.js](../web/indoor/classroom.js) 的挂件阴影。运行 `node --test tests/indoor-equipment.mjs tests/indoor-kit.mjs` 检查各楼安装方向、尺寸和陈设开关。

## 筑梦楼盥洗区

[盥洗区示意](../docs/evidence/hall.md)沿用考场图可定位的三四层端跨。[facilities.py](zhumeng/facilities.py) 中的 `basin_set` 生成一套盆、龙头与排水管。`Builder.loft` 依次连接等点数的圆角截面，平滑盆壁。装配脚本按 `BASIN_CENTERS` 在四间盥洗区复用同一套网格，碰撞仍由台面负责。更换台盆时先核对 `_vanity` 的开孔尺寸。

台面和墙面已有分缝，网页只对地面另加方砖纹理。调整盆间距或镜框时，同步校正 [model.js](../web/indoor/model.js) 中 `washroomFinish` 的接触阴影和镜面投影。用 `node tools/model.mjs zhumeng` 重建本楼，运行 `node --test tests/indoor-wash.mjs tests/walk.mjs tests/model.mjs` 核对留孔覆盖、排水口与出水嘴、台面通行和陈设开关。

## 室内可见性

[model.js](../web/indoor/model.js) 在楼内按每个实例的包围盒判断是否落在主相机视野中。走进教室后，`classroomEnclosures` 根据实际的旋转和缩放定位两面实墙、地板和天花板。朝走廊和外窗的两面始终当作整面开口，保留透过玻璃看到的其他楼层。靠近门槛时退出遮挡判断。透明材质保持原来的绘制顺序，水面倒影和太阳阴影仍读取全组实例。

刷新阴影和移动视点相邻发生时，实例顺序可能晚一帧传到显卡。主相机等 `instanceMatrix.onUpload` 确认当前版本后才缩短绘制范围。等待期间绘制整组，以免从旧顺序中截掉当前可见的墙面。

如果把教室的实墙改成有门窗的隔墙、楼板开洞，或加入朝向不沿南北轴的教室，先让这些开间跳过遮挡判断，再按新几何调整 `classroomEnclosures`。用 `node --test tests/indoor-visibility.mjs` 检查侧墙、门窗视线、换层和退出时的实例恢复。碰撞与室内地图始终使用完整清单。

## 追梦楼与圆梦楼

[装配脚本](wing_build.py) 与 [分区定义](wings/layout.py) 生成 `zhuimeng`（追梦楼）和 `yuanmeng`（圆梦楼）。注意区分 `zhumeng`（筑梦楼）和 `zhuimeng`（追梦楼）。

- 两楼的原点都是楼体西北角，分别取 [sitePlan](../web/plan.js) 的 `chase` 与 `yuanN`。估计外轮廓为 72.15 × 14.4 米和 58.25 × 33.7 米。估计首层标高 0.53 米，层高 3.82 米。门厅的挑檐、台阶、标识由网页 [corner-entries.js](../web/outdoor/corner-entries.js) 绘制。
- [分区](wings/layout.py) 里的 `zones` 同时驱动网格装配、室内地图和可走区域。`rect` 为西、北、东、南四条边，楼层从 0 开始计数。对齐 [追梦楼分区](../docs/evidence/zhuimeng.md) 和 [圆梦楼分区](../docs/evidence/yuanmeng.md) 后再调整通道。把考场作普通教室只用于示意。
- [门厅和栏板构件](wings/shapes.py) 与筑梦楼共用教室模板。清单的每个实例先记 `[x,y,z,朝向]`，可选尾部三项为 X、Y、Z 方向缩放量。改变尺寸时，网页里的门洞碰撞、桌椅和板书必须一起变换。
- 校方考场图只确认电梯和卫生间的相对位置。门套、按钮、百叶、把手和材质均为示意。模型只做到门外，按钮没有运行状态。换层用平面图上方的楼层按钮。
- `lift` 和 `wc` 各自以分区南边中点为原点，局部正 Z 朝走廊。四层复用门面网格，门后实墙留在楼层结构里。改门面时一并核对凸出的部件和碰撞框。[射线检查](../tests/indoor-light.mjs) 会从正面和斜面查看门缝，并核对按钮、把手的净空。
- 校方照片能定位两组转角入口，楼内各段连接方式仍待核实。模型暂按西侧各层连通、东侧上层连通处理圆梦楼。一层从大道进入天井的室外通道留空。若有新资料可修改具体楼层的分区、栏板、楼板与墙体。

## 复核

先看 [平面图解读](../docs/evidence/classroom.md) 和 [楼梯、卫生间取证](../docs/evidence/hall.md)。再从东门走到西门，从南门走到门厅，测试两处楼梯的折返。对照教室的前后门，确认关闭陈设后碰撞也消失。楼梯步行高度由踏步包络线计算，模型保留可见台阶。

从两座转角门厅的北面进入，分别向大道走出，再反向进入。沿追梦楼南廊走到东端，在圆梦楼一层由北翼绕天井走到南翼。检查点图换位、关闭陈设、换层、门扇和栏板边界。[两楼自动测试](../tests/wings.mjs) 会逐层核对房间可达性。

## 步行角色

[橘白猫](cat_build.py) 单独用 `node tools/model.mjs cat` 构建，生成可编辑的 `modeling/build/cat.blend` 与网页用的 `web/assets/cat/`。角色随步行者移动，不放入校区静态总装。用模型部件的局部原点控制步态，朝 Blender +Y 行进，导出后朝 Three.js −Z。角色脚下沿用室内楼层和室外台阶标高，第三人称镜头单独检测遮挡。检查时重点看四脚着地、贴墙收镜、楼梯和切换人称后位置是否保持。

## 西门

用 `node tools/model.mjs westgate` 单独重建。西门沿用教学楼的米制和构建入口。[装配脚本](westgate_build.py) 生成可编辑的 `modeling/build/westgate.blend`，以及 [网页模型及清单](../web/assets/westgate/)。三个教学楼的文件保持独立。西门在 Blender 4.5.9 LTS 验证过。通用版的高校示意牌匾需要本机中文字体，可将 `WESTGATE_FONT` 设为支持简体中文的字体文件路径。网页运行时无需安装该字体。

- 从校外正对西门朝东看，北侧即左侧是保安亭，南侧是校名墙。外墙接原围墙北端 Z = −21、南端 Z = 19.66。旧工程放样坐标保留在 [kit.py](westgate/kit.py)，由装配脚本换算为校园绝对坐标。门亭平面约 4.88 × 7.27 米、檐口约 2.82 米，均为估计。仅替换门区，保留原项目西桥及道路高程。
- 旧工程 LCYZ 本地照片 P05、P06 和校门近照用于观察。[窗门、室内和上层围护](westgate/pavilion.py)、[瓦垄](westgate/pantiles.py)、[伸缩门](westgate/gate_trim.py)、[梁枋](westgate/rafters.py)、[牌匾](westgate/plaques.py) 分开修改。程序生成的颜色、法线、粗糙度贴图打包进工程和 GLB。贴图源见 [finishes.py](westgate/finishes.py) 和 [ware.py](westgate/ware.py)。
- 已确认西窗可透视、值班室入口在南面靠西窗、上层柱间有格栅或网、清华金牌挂在西墙上排。照片中校名为八字“山东聊城第一中学”。25 块牌的具体内容、列位、网格形式、桌椅、外墙分段与年代仍待核实。原照片、校徽采样、高校标准字轮廓和字体文件不随项目分发。
- [校名八字轮廓](westgate/name_paths.py) 先核对汉字的部件、笔画和留白，再按西墙近照（2562 × 639）手描起收笔和倾斜。模糊处优先保留字的结构。调整时直接改闭合轮廓。[金字脚本](westgate/school_name.py) 参照砖缝估算透视，把交叠笔画并成字面，另做倒角、铜边和沿笔画变化的反光。“城”按土、成拆成九笔，内钩和斜钩之间留缝。“第”用十一笔分清两组竹字头与下部的三横。“东”补上端回锋，“中”保留左右字腔，“学”分清两点一撇和下部的子。笔锋、字厚、字距均为目测，具体连笔待更清晰照片核对。通用版排八字，本机版给校徽留位。
- 通用构建还会更新[远景字面网格](../web/outdoor/west-letters.js)，与精模同源，加载时和失败后都不用系统字库。先重建通用版，再用 `--local --assemble` 更新本机总装。验收时看[通用版的聊字](http://127.0.0.1:4178/#look=-48.33,1.61,7.88,-47.05,1.61,7.88,0,0)与[本机版的聊字](http://127.0.0.1:5188/#look=-48.33,1.61,8.71,-47.05,1.61,8.71,0,0)。[精模测试](../tests/westgate.mjs)和[室外测试](../tests/outdoor.mjs)共用[字面取样点](../tests/support/inscription.mjs)，从西侧检查“聊”“城”“第”“中”“学”的笔画与留白。另看[城、第同框](http://127.0.0.1:4178/#look=-48.89,1.67,9.42,-47.05,1.67,9.42,0,0)和[带校徽版近景](http://127.0.0.1:5188/#look=-48.89,1.67,10.1,-47.05,1.67,10.1,0,0)。变更墙位或字距时同步复核取样点。
- [总图](../web/plan.js) 的 `westGatePlan` 供加载前的碰撞、地图和简模共用。改尺寸后同步清单和总图，并检查柱脚、门轮和花台。[加载器](../web/outdoor/west-gate.js) 与三栋楼共用 `loadModelData`。GLB 使用 WebP、线性顶点色和米制 UV。走近约 165 米时请求资源，进入 136 米内显示精模，退至 150 米外切回简模。失败时保留简模，通行边界不变。
- 运行 `node --test tests/westgate.mjs tests/outdoor.mjs tests/offline.mjs`，再按[机位](../docs/tour.md#西门近景)复查。需要离线单页时运行 `node build.mjs`。提交时同步源文件、GLB 和清单，保留 [素材登记](../docs/assets/catalog.json) 里的许可待核项。

### 西门本机题字版

普通构建在 `web/assets/westgate/` 使用示意字形。需要核对本机旧工程的原牌匾时，先设置 `BLENDER_BIN`。有三座教学楼工程时可依次执行下列命令。预览命令会占用当前终端。

```powershell
node tools/model.mjs westgate --local --assemble
node build.mjs --local
node tools/preview.mjs --local
```

- [本机素材读取](westgate/local_art.py) 默认从项目同级的 `LCYZ_old/Art/Blender` 取材，或通过当前进程的 `LCYZ_ART` 指定该文件夹。在 `titles/sources.json` 核对 25 所高校，从 `WestGate.generated.blend` 读取 `12_Lettering` 和 `12_Awards`，从 `WestGate.art.blend` 的 `90_Artist` 只读校徽，排除旧校名笔画和与亭上梁枋重复的装饰。仅追加读取局部网格，旧工程不写回。若改动旧源高校牌匾，需先在旧工程重新生成该库。选用本机版而缺少原件时应停止构建并报错。
- 两条流程共享被 Git 忽略的 `modeling/build/westgate.blend` 和 `campus.blend`，以最后一次 Blender 重建为准。建议手工改动另存。仅本机版写入 `modeling/build/local/`，不覆盖通用网页文件。本机离线页为 `output/西门题字本机审阅.html`，只在本机打开。严禁提交或转发本机工程、离线页、题字校徽和含这些内容的截图。
- [清华金牌特写](http://127.0.0.1:5188/#tsinghua) · [全墙](http://127.0.0.1:5188/#plaques) · [校名墙](http://127.0.0.1:5188/#schoolwall)。以校徽内孔、各校题字笔画、清华年份和西北工业大学红底金字为重点。另用通用预览核对公开目录无本机数据。
- `tools/preview.mjs` 仅监听本机，普通预览默认 4178，`--local` 默认 5188。可用 `--port=端口号` 改端口。浏览器支持时用 Brotli 无损压缩传输，加载后恢复原始 GLB。静态托管需另行配置压缩，分别查看开发者工具中的传输量和资源大小。切回远景隐藏精模，保留已加载资源供返回时使用。

## 四个工程的总装

先保留手工编辑的副本。需要从零生成时运行 `node tools/model.mjs`，再运行 `node tools/model.mjs --assemble`。已有三个楼的工程时可以直接运行 `node tools/model.mjs westgate --assemble`，只重建西门后刷新总装。

[总装脚本](assemble.py) 将四份本地工程的可见根集合相对链接到 `modeling/build/campus.blend`。三栋楼的位置取自网页 `sitePlan`，分别对应 build、chase、yuanN，转换为 Blender 的 (X, −Z, 0)。西门按原点直接链接。打开总装核对位置，到各自工程修改构件。新增、删除或改名顶层集合后重新运行总装命令。移动时五个文件应放在同一个目录内。此总装用来核对四项 Blender 资产，网页生成的道路、桥、园景和导航仍在浏览器查看。
