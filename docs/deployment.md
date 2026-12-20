# 官网自动部署

## 发布边界

本项目在 GitHub Actions 中用 Node 构建 `dist/`（Vite + React，构建时预渲染），只发布 `dist/` 的内容；不构建 Server、不重启 Web/Worker，也不自动修改 Nginx。访问地址为 `https://mycontexta.com/`（综合入口）、`https://mycontexta.com/learn/`（Contexta 学习者页）与 `https://mycontexta.com/studio/`（Edition Loom），旧地址 `/product` 由 Nginx 308 到 `/`。

Nginx 按 [Server 官网接入说明](../../contexta-server/docs/architecture/product-site-deployment.md)配置：`/`、`/learn/`、`/studio/`、`/assets/`、`/media/` 与 favicon 从 `/srv/contexta/site/current/site/` 读取，`/product` 与 `/product/` 308 到 `/`。新增 `/learn/` 需由管理员手动在 contexta-server 的官网 virtual host 中放行并同步配置；本仓库不改动 Nginx。后续普通页面更新只切换静态版本，不 reload Nginx。

启用本仓库 `.github/workflows/deploy-site.yml` 后，`main` 的页面、源码、依赖或部署脚本变化会触发构建、校验和部署，也支持 Actions 页面手动执行。手动执行也只允许 `main`。部署并发串行，不中途取消正在上传的版本。首次接入完成前，使用 GitHub 自带的禁用工作流功能暂停发布，不再配置额外的启用变量。

## 2026-12 切换到 `site/` 布局

本次改版把归档目录从 `product/` 改为 `site/`，并放宽上传上限到 32 MiB（含两版宣传片）。服务器上的 `receive-site.py`、`activate-site.py` 由 root 持有，旧版会拒绝新归档，因此按以下顺序切换，中间 `/product/` 会短暂 404：

1. 管理员用日常管理密钥把新版 `scripts/receive-site.py` 与 `scripts/activate-site.py` 安装到 `/usr/local/libexec/contexta-site/`（见下文“部署公钥限制”）。
2. 合并到 `main`，等工作流上传并切换到第一份 `site/` 版本。
3. 立即同步 contexta-server `deploy/nginx/contexta.conf` 的官网 virtual host，`sudo nginx -t` 后 reload，验证 `/`、`/learn/`、`/studio/`、资源、宣传片与 `/product` 跳转。

回退到切换前的版本时，需要同时恢复旧版 Nginx 配置与旧版脚本。

## 一次性准备

### 服务器

目标主机需要 Python 3、OpenSSH、GNU timeout 和 Nginx。使用 Site 专用密钥，部署公钥安装在所选账号的 `~/.ssh/authorized_keys`，不复用本机管理员私钥。以运维账号创建发布目录，以下变量填写与 `SITE_SSH_USER` 对应的部署账号及其主组：

```bash
site_deploy_user='<部署账号>'
site_deploy_group='<部署账号主组>'
sudo install -d -m 755 -o "$site_deploy_user" -g "$site_deploy_group" \
  /srv/contexta/site /srv/contexta/site/releases /srv/contexta/site/incoming
```

已有目录时先确认所有者，不直接覆盖正在使用的发布指针。Nginx 用户需要遍历 `/srv/contexta/site/current` 及父目录的权限。部署用户只需写入 `/srv/contexta/site`，不需要写 Nginx 配置目录。服务器只接收上传，不从 GitHub 拉代码；但 GitHub 托管 runner 必须能够访问服务器 SSH 端口。

### 部署公钥限制

管理员使用日常管理密钥把本仓库 `scripts/receive-site.py` 与 `scripts/activate-site.py` 同步到服务器，再安装到以下固定位置：

```bash
sudo install -d -m 755 -o root -g root /usr/local/libexec/contexta-site
sudo install -m 644 -o root -g root receive-site.py activate-site.py \
  /usr/local/libexec/contexta-site/
```

在 `authorized_keys` 中只给 Site 部署公钥这一行添加前缀，公钥内容保持原值，其他日常管理公钥不变：

```text
restrict,command="/usr/bin/timeout 180 /usr/bin/python3 -I -B /usr/local/libexec/contexta-site/receive-site.py" ssh-ed25519 <Site 部署公钥内容> contexta-site-github-actions
```

`restrict` 禁用终端、端口转发、Agent/X11 转发和用户 SSH rc；强制命令只接受两条命令：`contexta-site manifest` 只读输出当前版本各公开文件的 SHA-256；`contexta-site deploy <commit-run-attempt> <sha256>` 从标准输入读取最多 32 MiB 的压缩静态归档，再调用固定的校验与激活脚本。超时为 180 秒，Python 使用隔离模式。普通命令、交互式登录、`sudo`、远程 Python、SFTP 和 SCP 都不在允许范围内，不能用这把密钥读取或写入任意服务器文件。

限制作用于这一把密钥，不改变登录账号经其他管理密钥获得的权限。仅添加 `restrict` 而没有强制命令仍会允许执行远程命令；不得移除强制命令或把它改回从标准输入执行 Python。接收脚本、激活脚本及父目录必须归 root 所有且不可由普通用户写入。

修改 `scripts/receive-site.py` 或 `scripts/activate-site.py` 时，先由管理员同步上述服务器副本，再发布工作流变更；GitHub 部署密钥不能安装或修改这些脚本。普通页面更新不需要此步骤。

### GitHub 仓库

在 `Settings → Secrets and variables → Actions` 配置以下五个 Repository secrets。服务器地址、端口和账号也不写入工作流或部署文档；更换服务器时同步修改连接信息及经验证的主机公钥：

| Secret | 内容 |
| --- | --- |
| `SITE_SSH_HOST` | 部署服务器的 IP 或主机名 |
| `SITE_SSH_PORT` | 服务器 SSH 端口 |
| `SITE_SSH_USER` | 静态目录所有者对应的部署账号 |
| `SITE_SSH_PRIVATE_KEY` | 该账号专用部署私钥，对应公钥已安装在服务器 |
| `SITE_SSH_KNOWN_HOSTS` | 经可信渠道确认的服务器 SSH 主机公钥行；非 22 端口使用 `[主机]:端口` 格式 |

工作流强制校验已知主机，不使用 `StrictHostKeyChecking=no` 或在流水线中临时信任扫描结果。不要直接复用管理员私钥。

部署公钥只需装在服务器，不另存为 Secret。完成 Secrets 与目录权限后，在 Actions 的 `Deploy site` 页面启用工作流，再手动运行 `main`。首次上传通过后再切换、检查并 reload Nginx，然后验证公网产品页和资源。当前已完成首次接入并启用工作流，之后推送到 `main` 即自动发布，无额外人工构建。需要暂停时使用该页面菜单中的 `Disable workflow`；禁用期间校验与部署都不自动运行，需要本地检查。

GitHub CLI 也可以从本机设置这些值；私钥以文件输入，避免回显：

```bash
gh secret set SITE_SSH_HOST --repo Olsondy/contexta-site
gh secret set SITE_SSH_PORT --repo Olsondy/contexta-site
gh secret set SITE_SSH_USER --repo Olsondy/contexta-site
gh secret set SITE_SSH_PRIVATE_KEY --repo Olsondy/contexta-site < /path/to/dedicated-key
gh secret set SITE_SSH_KNOWN_HOSTS --repo Olsondy/contexta-site < /path/to/verified-known-hosts
gh workflow enable deploy-site.yml --repo Olsondy/contexta-site
gh workflow run deploy-site.yml --ref main --repo Olsondy/contexta-site
```

暂停后续触发使用 `gh workflow disable deploy-site.yml --repo Olsondy/contexta-site`。禁用工作流不会取消已经运行的发布，回退前先确认没有部署正在执行。

平台依据：[GitHub Actions 部署与并发控制](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments)。

## 日常修改

1. 修改 `src/` 或页面 HTML，用 `pnpm dev` 本地预览。宣传片换片时，用 contexta-resources 里的新成片运行 `./scripts/promo-web.sh <竖版.mp4> <横版.mp4>`。
2. 运行 `pnpm build && python3 scripts/package-site.py` 校验发布内容：三页必须存在且已预渲染，HTML/CSS 引用的文件必须都在 `dist/` 内，文件类型限于页面、脚本、样式、字体、图片和 MP4，全量压缩归档不超过 32 MiB。
3. 提交推送 `main`，查看 Actions 的构建、校验和部署结果。只改文档或宣传短片源码不会自动部署；需要时可手动触发。

工作流不使用 `git archive` 打包整个仓库，只打包经过校验的 `dist/`。版本名由完整 commit SHA、run ID 和 attempt 组成。

发布是增量的：`deploy-site.sh` 先用 `contexta-site manifest` 取回当前版本的文件哈希，`package-site.py --base` 据此只打包内容变化的文件，并附上列出全部文件与 SHA-256 的 `manifest.json`；再通过一次 SSH 把归档发送给固定接收脚本，不上传或执行客户端提供的代码。宣传片未变化时归档只有页面、脚本与样式，跨境线路变慢也能在超时内完成；换片时仍需上传完整视频。

远端核对归档 SHA-256 和路径，拒绝越界文件、链接、重复成员及缺少必要文件的归档；清单中未随归档上传的文件从当前版本硬链接（跨文件系统时复制）进新版本，逐个核对哈希，上传文件也须与清单一致，清单之外的文件不进入新版本。任一校验失败都不会改变当前指针。每个版本目录仍是完整站点，回退方式不变。不带 `manifest.json` 的归档按全量版本处理。

## 目录与回退

```text
/srv/contexta/site/
├── incoming/                         待校验的归档；激活或校验失败后删除（被超时强杀时可能残留 .upload-*，可手动清理）
├── releases/<commit>-<run>-<attempt>/
│   ├── release.txt                   commit/run 与归档 SHA-256
│   └── site/
│       ├── index.html                /
│       ├── learn/index.html          /learn/
│       ├── studio/index.html         /studio/
│       ├── assets/                   带哈希的 JS/CSS/字体
│       ├── media/                    网页版宣传片与封面
│       └── favicon.svg、edition-loom.png
└── current -> releases/<commit>-<run>-<attempt>
```

文件先解压到新的临时目录，必要文件齐全后登记版本，最后原子替换 `current` 符号链接；激活期间使用主机文件锁。保留历史版本，不自动删除已验收版本。切换只保证目录指针原子更新，不保证跨切换时刻的多个浏览器请求来自同一版本，资源更新保持兼容。

需要回退时，在目标 Linux 主机以部署用户选定上一份已验收版本，并切换 `current`；先暂停自动部署，避免下一次 push 又更新：

```bash
cd /srv/contexta/site
previous='<上一份已验收的发布目录名>'
test -s "releases/$previous/site/index.html"
ln -s "releases/$previous" current.rollback
mv -Tf current.rollback current
```

上述回退通过日常管理密钥执行；受限的 GitHub 部署密钥不接受这些 Shell 命令。

不需要回滚 Server 镜像或 reload Nginx。Nginx 为页面、`media/` 与 favicon 配置 `Cache-Control: no-cache`；`assets/` 文件名带内容哈希，可长期缓存。成功上传只证明静态目录已切换，不等于 DNS、TLS、Nginx 分流或页面视觉已验收；首次接通后仍需验证真实网址。失败的上传归档、未启用版本和历史目录由运维按需要清理。

## 验证记录

2026-11-06 首次实现已通过资源校验、17 个公开文件的打包范围检查、Shell/JavaScript 语法检查、工作流 YAML 与触发条件检查，以及 `PYTHONDONTWRITEBYTECODE=1 python3 scripts/test-deployment.py` 的 7 项部署测试。

同日已安装专用部署公钥并验证 SSH 登录，GitHub 保存部署私钥和服务器主机公钥。工作流启用后的首次发布 `42145184305` 校验和部署成功，目标主机 Nginx、DNS 和 TLS 已接通，公网产品页和全部现存静态资源可读，`www` 保留路径和查询参数跳转根域名；完整接入记录见 Server 产品页接入说明。

后续按用户要求，连接地址、端口和账号也改为从 Secrets 读取，共五个 Secrets；移除当前工作流和文档中的真实连接信息。已有 Git 历史保留原记录，本次不重写历史。

同日给部署公钥加上 `restrict` 与固定接收命令，服务器脚本由 root 持有，传输改成单次 SSH 发送静态归档。12 项部署测试通过；使用实际部署私钥验证普通命令、`sudo`、远程 Python、交互式 Shell、SFTP、PTY 和远程端口转发均被拒绝，损坏归档被拒绝且不切换版本，日常管理密钥仍可登录。接收脚本及激活脚本更新必须经管理员另行安装。
