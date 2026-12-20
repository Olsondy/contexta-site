# AGENTS.md

contexta-site 的维护说明：mycontexta.com 官网（`/` 综合入口、`/learn/` Contexta 学习者页、`/studio/` Edition Loom 介绍页）和宣传短片源码。

## 目录

| 路径 | 内容 |
| --- | --- |
| `index.html`、`learn/index.html`、`studio/index.html` | 三个页面的 HTML 入口（head、主题脚本）；正文由 React 组件预渲染 |
| `src/home/`、`src/contexta/`、`src/studio/` | 三个页面的组件、样式与动效模块 |
| `src/shared/` | 共用外壳：令牌与布局 `site.css`、字体、顶栏、页脚、主题切换、Logo |
| `src/content/` | 示例词卡数据 `words.ts`、试一题与义项数据 `quiz.ts`；小程序名称、入口链接、H5 地址与宣传片路径 `site.ts` |
| `src/assets/` | Edition Loom 图标、官网「怎么练」10 张浅色/深色小程序截图（`screens/`）与可选小程序码 |
| `public/` | 原样发布的文件：favicon、`media/` 网页版宣传片与封面 |
| `scripts/` | 预渲染、宣传片转码、打包与部署脚本 |
| `PRODUCT.md` | 官网可以说什么、不能说什么 |
| `DESIGN.md` | 视觉系统与页面结构 |

技术栈：Vite + React 19 + TypeScript + GSAP + Lenis，Biome 负责格式与 Lint，包管理固定 pnpm。页面在构建时预渲染成完整 HTML，再在浏览器里接管交互；动效模块挂在组件的 effect 里，离开视野即停止并在卸载时完整清理。

## 本地预览与部署

```bash
pnpm install
pnpm dev        # http://127.0.0.1:5173，/、/learn/ 与 /studio/
pnpm build      # tsc → vite build → 预渲染，输出 dist/
pnpm preview    # 预览 dist/
pnpm check      # Biome
```

发布内容只有 `dist/`（三页 HTML、带哈希的 JS/CSS/字体、`public/` 原样文件）。Nginx 从发布目录的 `site/` 提供 `/`、`/learn/`、`/studio/`、`/assets/` 与 `/media/`，`/product` 308 到 `/`。

自动部署以 [docs/deployment.md](docs/deployment.md) 为准：`main` 的页面、源码或部署脚本改动先构建、校验，再上传并切换静态目录。连接地址、端口、账号、专用部署私钥和服务器主机公钥统一从 Repository secrets 读取，不在源码或文档中写真实连接信息，不另设启用变量；暂停发布使用 GitHub 自带的禁用工作流功能。不把密钥写入代码或在流水线中关闭 SSH 主机校验。提交前可运行 `pnpm build && python3 scripts/package-site.py` 检查发布内容。

部署公钥必须通过 `restrict,command="…"` 绑定管理员安装的固定接收脚本，只接收静态归档（及只读查询当前版本文件哈希，用于增量上传），不允许任意 Shell、Python、SFTP 或转发。`scripts/receive-site.py` 与 `scripts/activate-site.py` 在服务器的副本及其目录归 root 所有，自动部署密钥不能更新它们；修改这两个脚本后，管理员必须另行同步服务器副本，详见部署文档。

## 文案

- 范围以 `PRODUCT.md` 为准：只描述小程序当前已有的能力，不写用户数、证言或效果数据。
- 官网品牌当前使用「语境助手」；微信搜索、复制内容与打开说明使用完整登记名「奥尔森迪语境助手」；首页复制按钮文字显示「复制「语境助手」」，复制内容不变。「奥尔森迪」是必带的个体户主体名前缀，后续计划改为「奥尔森迪语境自修」，官网随小程序实际更名同步，见 `PRODUCT.md`。
- 字体（Satoshi、仓耳渔阳体、Jaldi）不进本仓库：`src/shared/fonts.css` 只引用 `https://assets.mycontexta.com/fonts/` 的完整 WOFF2，资源站只对 Contexta 自有域名（含本地 `http://127.0.0.1:5173`）开放跨域，见 contexta-server ADR 0119；许可见 `THIRD_PARTY_NOTICES.md`。改文案无需处理字体。

## 小程序与网页版入口

入口配置集中在 `src/content/site.ts`：

- **小程序码**：放到 `src/assets/miniprogram-code.png`（建议不小于 480×480 的 PNG）后，结尾入口在桌面显示；文件不存在时不渲染码位，只保留完整名称与复制按钮，不把品牌标志伪装成小程序码。
- **微信搜索**：始终提供完整登记名「奥尔森迪语境助手」与复制按钮，复制结果在当前段落显示。
- **打开小程序按钮**（仅触屏设备）：`MINIPROGRAM_LINK` 填微信 URL Link（`https://wxaurl.cn/...`）或明文 URL Scheme（`weixin://dl/business/?...`）；留空时不显示。URL Link 有有效期，过期前要重新生成替换。
- **网页版**：`H5_LINK` 留空时顶栏与结尾显示「敬请期待」且不可点击；H5 上线后填地址，变成「打开网页版」。

## 宣传短片

设计原型与宣传短片的源码、成片、制作脚本都在私有仓库 contexta-resources 的 `assets/site/`（`prototypes/`、`promo/`），本仓库不保存；制作方法见那边的 README。官网放的是网页版：竖版给手机与竖屏、横版给宽屏（选片媒体查询配置在 `src/content/site.ts` 的 `PROMO.wideQuery`，每次只下载一个版本），由 `scripts/promo-web.sh <竖版.mp4> <横版.mp4>`（参数为 contexta-resources 里的成片路径）转码到 `public/media/`（文件名固定，页面无需改动）。宣传片直接作为 `/learn/` 首屏（`src/contexta/Film.tsx` + `src/contexta/film-room.ts`）：静音循环前 17.7 秒并支持开启声音观看完整 60 秒，四周由边缘采样画布延伸底色，离开视野暂停播放并停止画布绘制。
