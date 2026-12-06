"""把 v5 解说（out/vo/，film-vo.py 生成）摆到时间轴上，与指定风格的配乐混音，再换进已渲染视频的音轨（画面不重渲）。
用法：python3 film-mix.py [--orient vertical|landscape] [--styles bounce pop] [--hook] [--no-vo]
画面取 out/<orient>/master/film-60s.mp4（钩子为 hook.mp4，由 film(-v).html?hook 渲染）；配乐取 out/audio/film-audio-<风格>.wav
（marimba 为原版 film-audio.wav）。输出混音 out/audio/<film|hook>-audio-<风格>-vo.wav 与成片
out/<orient>/v5-<film-60s|hook>-<orient>-<风格>-vo.mp4。换版本或挪时间只改 CUES。需要 ffmpeg。
--hook：开场到品牌出场（S(2) 前）硬接落版（S(22) 起），与合成页的 ?hook 剪点一致；两段相差整 20 小节，配乐不掉拍。
"""
import argparse, subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / 'out'
AUDIO = OUT / 'audio'
LEN = 60.59

# 剪点与合成页一致：T0=9.45，112 BPM，每小节 4 拍
BAR = 4 * 60 / 112
HOOK_CUT, HOOK_JUMP = 9.45 + 2 * BAR, 20 * BAR
HOOK_LEN = round(LEN - HOOK_JUMP, 2)

# (起始秒, 文件, 变速)。变速 >1 为加快且不变调。时间对齐 film-vo.py 的时间窗与镜头表。
CUES = [
    (0.30, '01-t0', 1.0),   # 今天，你背了多少个单词？
    (3.15, '02-t1', 1.0),   # 一千个？（计数冲到 1,024 前）
    (5.35, '03-t0', 1.0),   # 背了三十七遍，放进句子里，还是没认出来。
    (9.95, '04-t0', 1.08),  # 认识一下，语境助手。
    (12.02, '05-t0', 1.04), # 把单词放回句子里练。
    (14.15, '06-t1', 1.0),  # 词卡
    (18.35, '07-t1', 1.0),  # 中文辅助
    (22.45, '08-t0', 1.0),  # 语境题
    (26.75, '09-t0', 1.0),  # 深入解析
    (31.00, '10-t0', 1.0),  # 快切
    (35.75, '11-t0', 1.0),  # 学完
    (39.95, '12-t0', 1.0),  # 今日
    (44.55, '13-t0', 1.0),  # 深色
    (48.40, '14-t0', 1.0),  # 回扣
    (52.85, '15-t0', 1.0),  # 这一次，认出来了。
    (56.75, '16-t0', 1.0),  # 落版
]
# 钩子：前 5 句原样，落版那句随剪点前移
HOOK_CUES = CUES[:5] + [(round(CUES[-1][0] - HOOK_JUMP, 3), CUES[-1][1], CUES[-1][2])]

ap = argparse.ArgumentParser()
ap.add_argument('--orient', choices=['vertical', 'landscape'], default='vertical')
ap.add_argument('--styles', nargs='*', default=['bounce', 'pop'])
ap.add_argument('--hook', action='store_true')
ap.add_argument('--no-vo', action='store_true')
ap.add_argument('--vo-dir', type=Path, default=OUT / 'vo' / 'faccba1a', help='解说所在目录 out/vo/<音色 id 前 8 位>，默认「温柔动听女声」')
a = ap.parse_args()

kind = 'hook' if a.hook else 'film-60s'
length, cues = (HOOK_LEN, HOOK_CUES) if a.hook else (LEN, CUES)
video_in = OUT / a.orient / 'master' / f'{kind}.mp4'
if a.hook:  # 配乐按剪点拼接，接缝 30 ms 交叉淡化
    xf = .03
    bed_in = (f'[0:a]asplit=2[b1][b2];[b1]atrim=0:{HOOK_CUT:.4f},asetpts=PTS-STARTPTS[h1];'
              f'[b2]atrim={HOOK_CUT + HOOK_JUMP - xf:.4f},asetpts=PTS-STARTPTS[h2];[h1][h2]acrossfade=d={xf},')
else:
    bed_in = '[0:a]'

for style in a.styles:
    bed = AUDIO / ('film-audio.wav' if style == 'marimba' else f'film-audio-{style}.wav')
    suffix = '' if a.no_vo else '-vo'
    mix = AUDIO / f'{"hook" if a.hook else "film"}-audio-{style}{suffix}.wav'
    inputs = ['-i', str(bed)]
    if a.no_vo:
        graph = f'{bed_in}aresample=48000,loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur={length},atrim=0:{length}[out]'
    else:
        chains = []
        for k, (t, name, tempo) in enumerate(cues, 1):
            inputs += ['-i', str(a.vo_dir / f'{name}.wav')]
            chains.append(f'[{k}:a]aresample=48000,{f"atempo={tempo}," if tempo != 1.0 else ""}adelay={round(t * 1000)}:all=1[v{k}]')
        vo = ''.join(f'[v{k}]' for k in range(1, len(cues) + 1))
        graph = ';'.join(chains + [
            f'{vo}amix=inputs={len(cues)}:normalize=0,apad=whole_dur={length},atrim=0:{length},'
            'loudnorm=I=-16:TP=-2:LRA=7,aformat=channel_layouts=stereo,asplit=2[vo][key]',
            # 配乐先统一到 -20 LUFS；说话时再压低约 5 dB，句间 0.35 秒内恢复
            f'{bed_in}aresample=48000,loudnorm=I=-20:TP=-2:LRA=11[bed]',
            '[bed][key]sidechaincompress=threshold=0.06:ratio=2.5:attack=15:release=350:makeup=1[ducked]',
            '[ducked][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95[out]',
        ])
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', graph,
                    '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_s16le', str(mix)], check=True)
    video = OUT / a.orient / f'v5-{kind}-{a.orient}-{style}{suffix}.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(video_in), '-i', str(mix),
                    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest',
                    '-movflags', '+faststart', str(video)], check=True)
    print('wrote', mix.name, video.relative_to(OUT))
