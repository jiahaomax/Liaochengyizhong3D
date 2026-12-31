# 校园漫游双站发布

推送到 `main` 后，[发布工作流](../../.github/workflows/pages.yml) 测试网页，将 `web/` 的发布副本和同内容的 ZIP 一起发布到 GitHub Pages。构建时还会生成 `version.json`，记录提交、工作流运行序号和压缩包的 SHA-256 摘要。

国内站的 `lcyz-sync.timer` 每分钟检查一次新版本。网页内容相同时，只更新版本清单，无需重新下载模型或重启网站。网页有变化时，`lcyz-sync.service` 用临时账户通过 HTTPS 下载并校验压缩包，在临时目录展开和预压缩网页。下载失败时，线上版本保持不变，下次会重试。

本机安装的 `activate.sh` 切换 `/srv/lcyz-campus/current` 并重启 `lcyz-campus.service`。如果本机首页或版本清单与新文件不符，脚本会切回上一版。成功后上一个版本由 `/srv/lcyz-campus/previous` 指向。

## 模型压缩

[打包脚本](campus.py)在 Actions 的临时站点调用 [Brotli 构建](brotli.mjs)，仅需 Node.js 22 当前维护版与 Python 3。三栋楼、西门、猫各保留原始 GLB，再按质量 5 生成带内容摘要的 `.br.bin`。构建时检查源模型摘要、排除本机题字版，并用随站点提供的解码器逐字节比对。只改发布副本的清单。内置压缩包和原文件均计入国内镜像 128 MiB 上限，原同步器无需更新。

浏览器从清单读取相对地址。一个短期 [Worker](../../web/indoor/brotli.js) 在后台用站内 WebAssembly 分块解压并检查长度和 CRC32。文件按二进制数据请求，无需为 Brotli 设置服务器响应头。加载、启动或校验失败时，[模型加载器](../../web/indoor/model.js)按模型回退到原始 GLB。无压缩字段的源站和离线包沿用原有入口。清单和压缩包只随发布生成，勿手工提交副本。

在仓库根目录复现发布构建，输出目录必须尚不存在。把生成的目录作为静态网站根目录提供。浏览器网络面板应出现带摘要的 `.br.bin` 和站内解码器。正常加载没有同模型的 `.glb` 请求。

```sh
python -I tools/deploy/campus.py pack output/pages-preview "$(git rev-parse HEAD)" 1
python -m http.server 4190 --bind 127.0.0.1 --directory output/pages-preview
```

## 在 fork 预览

在自己的公开 fork 开启 Actions，在 Settings → Pages 选择 GitHub Actions。已经登记发布工作流时，可在 Actions 里手动选择预览分支。

若首次打开 Actions 显示没有工作流，在该 fork 的 Settings → Secrets and variables → Actions → Variables 新建仓库变量 `PAGES_PREVIEW_BRANCH`，填入完整分支名（例如 `modify-controls`）。下次推送该分支的提交即可启动检查和发布。清空变量可停止预览分支自动发布。先确认目标分支含这版工作流，避免把私人文件放进 `web/`。

预览会替换该 fork 现有的 Pages 站点。若给 `github-pages` 环境设置了分支限制，需要允许对应分支。原仓库仍只从 `main` 发布，国内站核对步骤只在原仓库执行。PR 检查会运行相同的双站打包步骤，不会发布。

## 核对上线结果

对照 [GitHub Pages 版本](https://xuehaiwang.github.io/Liaochengyizhong3D/version.json) 和[国内站版本](http://39.106.255.92/version.json) 的 `commit`。工作流最后一步会从公网比对国内站清单。超时后，国内站仍会继续尝试同步。需要重新发布时，在 Actions 里对 `main` 选择 **Run workflow**。

在服务器上查看同步状态或立即检查更新，可分别执行以下命令。

```sh
systemctl list-timers lcyz-sync.timer
journalctl -u lcyz-sync.service -n 30 --no-pager
sudo systemctl start lcyz-sync.service
```

日常更新无需登录服务器。同步器只接收网页文件。修改本目录的同步程序或服务配置后，维护者需单独审核并更新服务器的 `/usr/local/lib/lcyz-campus/` 和 `/etc/systemd/system/lcyz-sync.*`。工作流无需服务器密码或 SSH 私钥。
