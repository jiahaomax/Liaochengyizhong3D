# 第三方来源与使用范围

项目参考了多个年份的资料。下表区分网页实际分发的内容和只用于对照的原件。详细链接、文件范围及待核事项见[素材清单](docs/assets/catalog.json)。

## 随网页提供

| 内容 | 出处和处理 |
| --- | --- |
| Three.js r160 | Copyright © 2010-2023 three.js authors。[Three.js](https://threejs.org/) 的本地副本位于 `web/vendor/three.min.js`，按 [MIT 许可全文](web/vendor/THREE-LICENSE.txt) 保留声明。构建离线页时也嵌入该声明。 |
| Brotli 解码器 | [brotli-dec-wasm 2.3.2](https://www.npmjs.com/package/brotli-dec-wasm/v/2.3.2)，Copyright (c) 2026 Yulong Ming。发布站点使用包内的 JS 和 WebAssembly，附 [MIT 许可全文](web/vendor/brotli/LICENSE-MIT.txt)。 |
| 校园外缘 | © OpenStreetMap contributors。[way 604218730](https://www.openstreetmap.org/way/604218730) 经简化、坐标变换后用于 `web/outdoor/campus.js` 中的 `campus`。原数据按 [ODbL](https://www.openstreetmap.org/copyright) 提供。网页保留署名，公开前还需复核数据共享范围。 |

## 本地校对

- [Esri World Imagery](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer) 影像署名为 Esri, Vantor, Earthstar Geographics, and the GIS User Community。仅在本地比较屋顶轮廓、楼间开口和操场位置。公开前还需复核依据影像估算的参数及其使用条件。
- [《回忆聊城一中》](https://www.bilibili.com/video/BV1FK41157hf/) 用于核对校门、园景、玻璃连廊及东侧车棚。校友提供的车棚截图对应约 02:02。
- [聊城一中航拍](https://www.bilibili.com/video/BV1UK4y1H7Cj/) 与[运动会视频](https://www.bilibili.com/video/BV1XWHszbEAC/) 用于核对教学区、东翼和运动区。
- 聊城一中的[校区示意图](https://lcsjyy.lcedu.cn/player/data1/2025/6/30/10/8/d37ca29a26314d44a09af715eb475a08/7a34ef32b55a9bcf8d8f61cae3cee193.png)、[林荫道照片](https://lcsjyy.lcedu.cn/player/uploads/school/album/2022/1226/251/63a9540663561.jpg)和楼门近照用于校对楼名、朝向及外观。

原图、截图、视频、影像瓦片和本地对照页均留在发布目录之外。引用链接用于追溯来源，不代表已获原件的再分发许可。项目代码及模型的许可另行确定，以上第三方条款各自适用。

## 西门的本地参考与字形

保安亭、校名墙与围墙改编自 LCYZ 老校区项目的参数模型。照片仅作本机对照。通用网页目录中未收录原照片、采样校徽或高校徽标文件。校名八字参照用户提供的近照手描字面轮廓，在 Blender 中生成浮雕及远景字面网格。通用版高校铭牌在构建时取本机中文字体轮廓，工程不附字体文件。本机专用校徽与高校原题字仅在本地版本中加载。公开前需核对导出字形、模型与牌文的使用范围，见[素材清单](docs/assets/catalog.json)。
