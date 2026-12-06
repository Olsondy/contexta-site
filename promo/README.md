# 宣传短片

Contexta｜语境助手的宣传短片。画面、配乐与音效全部由代码生成，没有使用第三方版权素材。每个版本一个目录，各自带合成页、脚本、字体和成片。

| 目录 | 内容 |
| --- | --- |
| [`v5/`](v5/) | 60 秒产品片与 17.7 秒钩子，横版 1920×1080 与竖版 1080×1920，中文解说 |
| [`v4/`](v4/README.md) | 30 秒竖屏故事片（含中文解说）；也保留 v3「语境透镜」与 15 秒版的合成页和配乐脚本 |

## v5 成片

成片在 `v5/out/`，按画幅分目录：

| 路径 | 内容 |
| --- | --- |
| `landscape/`、`vertical/` | `v5-film-60s-<画幅>-<配乐>-vo.mp4` 为 60 秒全片，`v5-hook-<画幅>-<配乐>-vo.mp4` 为钩子；配乐为 bounce 或 pop |
| `landscape/master/`、`vertical/master/` | 不含解说的画面底片，混音时只替换音轨 |
| `audio/` | 各风格配乐与混好解说的音轨 |
| `vo/` | Fish Audio 生成的逐句解说 |

制作流程：

```bash
cd promo/v5
python3 film-audio.py bounce                                      # 配乐 → out/audio/film-audio-bounce.wav
node render.js film-v.html out/audio/film-audio-bounce.wav out/vertical/master/film-60s.mp4
node render.js 'film-v.html?hook' out/audio/film-audio-bounce.wav out/vertical/master/hook.mp4
python3 film-vo.py --takes 2                                      # 解说 → out/vo/<音色>/
python3 film-mix.py --orient vertical --styles bounce pop         # 全片配音混音
python3 film-mix.py --orient vertical --styles bounce pop --hook  # 钩子配音混音
```

横版把 `film-v.html` 换成 `film.html`、`--orient` 换成 `landscape`。钩子是全片开场到品牌出场，硬接结尾的微信搜索落版，剪点与配乐的小节对齐。依赖：Node（`playwright-core`，使用本机 Chrome）、Python 3、ffmpeg；生成解说需要 `contexta-site/.env` 里的 Fish Audio 密钥与音色（`FISH_AUDIO_API_KEY`、`FISH_AUDIO_MODEL_ID`）。

仓库只保存 bounce 配乐的四个成片；pop 成片、画面底片与 WAV 被 Git 忽略，需要时按上面的命令重新生成。`v5/fonts/` 的字体与小程序一致，许可文件随附（Noto、Jaldi 为 OFL，Satoshi 为 ITF FFL，仓耳渔阳体见 NOTICE）。
