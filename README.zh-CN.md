# contexta-site

[English](README.md) | 简体中文

**Contexta｜语境助手**的产品官网，以及内容工作台 **Edition Loom** 的介绍页。语境助手是一款在语境中学英语单词的微信小程序。线上地址：[mycontexta.com](https://mycontexta.com)。

在语境助手里，选好词本、挑一个词，在它的语境题组里作答，立即看到反馈、解析和易混词辨析。

| 页面 | 路径 |
| --- | --- |
| 语境助手（学习者） | [`/`](https://mycontexta.com/) |
| Edition Loom | [`/studio/`](https://mycontexta.com/studio/) |

## 技术栈

Vite、React 19 与 TypeScript。两个页面在构建时预渲染成静态 HTML，再在浏览器里接管交互。格式与 Lint 用 Biome，包管理用 pnpm。

## 快速开始

需要 Node.js 22.12+ 与 pnpm 10。

```bash
pnpm install
pnpm dev       # http://127.0.0.1:5173（/ 与 /studio/）
pnpm build     # 类型检查、构建并预渲染到 dist/
pnpm preview   # 预览 dist/
pnpm check     # Biome 格式与 Lint 检查
```

## 目录结构

| 路径 | 内容 |
| --- | --- |
| `index.html`、`studio/index.html` | 两个页面的 HTML 入口 |
| `src/contexta/`、`src/studio/` | 两个页面各自的组件、样式与动效 |
| `src/shared/` | 共用外壳：设计令牌、字体、顶栏、页脚、主题切换、Logo |
| `src/content/` | 示例词卡与站点配置（小程序名称、入口链接、宣传片） |
| `public/` | 原样发布的文件：favicon 与网页版宣传片 |
| `scripts/` | 预渲染、字体子集、宣传片转码、打包与部署脚本 |
| `promo/` | 宣传短片源码与成片，按版本分目录（不发布） |
| `prototypes/` | 设计方向原型（不发布） |

## 文档

- [docs/deployment.md](docs/deployment.md)：构建、打包与 `main` 分支自动部署
- [PRODUCT.md](PRODUCT.md)：官网对产品可以说什么、不能说什么
- [DESIGN.md](DESIGN.md)：视觉系统与页面结构
- [promo/README.md](promo/README.md)：宣传短片与制作方法
