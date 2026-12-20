# contexta-site

English | [简体中文](README.zh-CN.md)

The website of **Contexta｜语境助手**, a WeChat Mini Program for learning English words in context, and the introduction page of **Edition Loom**, its content studio. Live at [mycontexta.com](https://mycontexta.com).

In Contexta, you pick a wordbook, choose a word and work through its set of context questions, with instant feedback, explanations and comparisons of easily confused words.

| Page | Path |
| --- | --- |
| Home | [`/`](https://mycontexta.com/) |
| Contexta, for learners | [`/learn/`](https://mycontexta.com/learn/) |
| Edition Loom | [`/studio/`](https://mycontexta.com/studio/) |

## Tech stack

Vite, React 19, TypeScript.

## Getting started

Requires Node.js 22.12+ and pnpm 10.

```bash
pnpm install
pnpm dev       # http://127.0.0.1:5173 (/, /learn/ and /studio/)
pnpm build     # type-check, build and prerender to dist/
pnpm preview   # serve dist/
pnpm check     # Biome lint and format check
```

## Project structure

| Path | Contents |
| --- | --- |
| `index.html`, `learn/index.html`, `studio/index.html` | HTML entry points of the three pages |
| `src/home/`, `src/contexta/`, `src/studio/` | Components, styles and motion for each page |
| `src/shared/` | Shared shell: design tokens, fonts, top bar, footer, theme toggle, logo |
| `src/content/` | Sample word cards and site settings (Mini Program name, links, promo film) |
| `public/` | Files published as-is: favicon and the web promo film |
| `scripts/` | Prerendering, promo transcoding, packaging and deployment |

## Documentation

All documents below are in Chinese.

- [docs/deployment.md](docs/deployment.md): build, packaging and automatic deployment from `main`
- [PRODUCT.md](PRODUCT.md): what the site may and may not say about the product
- [DESIGN.md](DESIGN.md): visual system and page structure
