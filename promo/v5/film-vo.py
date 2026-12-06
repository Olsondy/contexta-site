"""v5 60 秒全片的中文解说：逐句请求 Fish Audio TTS（音色见 contexta-site/.env.txt 的 FISH_AUDIO_MODEL_ID），
（默认 Fish Audio 公开音色「温柔动听女声」，--voice 可换）每句生成若干版本，去首尾静音后存为 out/vo/<句号>-t<版本>.wav，并报告时长能否放进时间窗。
密钥只从 .env.txt 读取，不打印。时间窗对齐 film.html / film-v.html 的镜头表（T0=9.45，112 BPM，每镜两小节）。
用法：python3 film-vo.py [--takes 2] [--first-take 0] [--lines 3 5] [--text N=新台词 ...]
"""
import argparse, io, json, subprocess, urllib.request, urllib.error, wave, struct
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / 'out' / 'vo'

# (起, 止, 台词)。止 = 这句最晚要说完的时间。
LINES = [
    (0.30, 2.70, '今天，你背了多少个单词？'),
    (3.10, 4.30, '一千个？'),
    (5.40, 9.00, '背了三十七遍，放进句子里，还是没认出来。'),
    (10.20, 11.90, '认识一下，语境助手。'),
    (11.95, 13.70, '把单词放回句子里练。'),
    (14.10, 17.80, '点开一个词，先读它的语境。'),
    (18.30, 22.10, '卡住了，就打开中文辅助。'),
    (22.45, 26.40, '选完马上知道对错，还讲清为什么。'),
    (26.75, 30.70, '最容易混的那个选项，单独拿出来对比。'),
    (31.00, 34.90, '一个词，一句话，一道题。'),
    (35.70, 39.30, '做完一组，才算真的学完。'),
    (39.90, 43.60, '每天学了多少，都看得见。'),
    (44.50, 47.80, '夜里练，也不刺眼。'),
    (48.40, 50.60, '再看到老师这句话——'),
    (52.85, 55.20, '这一次，认出来了。'),
    (57.00, 60.30, '语境助手，一个单词，一次语境练习。'),
]


def env():
    vals = {}
    for line in (HERE.parent.parent / '.env.txt').read_text().splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            k, v = line.split('=', 1)
            vals[k.strip()] = v.strip().strip('"\'')
    return vals['FISH_AUDIO_API_KEY'], vals['FISH_AUDIO_MODEL_ID']


def tts(text, key, voice, model):
    body = json.dumps({'text': text, 'reference_id': voice, 'format': 'wav', 'sample_rate': 44100, 'normalize': True, 'latency': 'normal'}).encode()
    req = urllib.request.Request('https://api.fish.audio/v1/tts', body, {'Authorization': f'Bearer {key}', 'Content-Type': 'application/json', 'model': model})
    return urllib.request.urlopen(req, timeout=300).read()


def trim(data):
    # Fish 返回的 wav 头可能不规范，统一经 ffmpeg 转成 44.1kHz 单声道 16bit 再切静音
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', '-', '-ac', '1', '-ar', '44100', '-f', 's16le', '-'], input=data, capture_output=True, check=True).stdout
    s = struct.unpack(f'<{len(pcm) // 2}h', pcm)
    loud = [k for k, v in enumerate(s) if abs(v) > 500]
    pad = int(0.03 * 44100)
    return s[max(0, loud[0] - pad): loud[-1] + pad] if loud else s


ap = argparse.ArgumentParser()
ap.add_argument('--takes', type=int, default=2)
ap.add_argument('--first-take', type=int, default=0)
ap.add_argument('--lines', type=int, nargs='*')
ap.add_argument('--text', nargs='*', default=[], help='N=台词，替换第 N 句')
ap.add_argument('--model', default='s2.1-pro-free')  # 账户无余额时 s1 返回 402，免费模型可用
ap.add_argument('--voice', default='faccba1a8ac54016bcfc02761285e67f', help='Fish Audio 公开音色 id，默认「温柔动听女声」；结果存到 out/vo/<id 前 8 位>/')
a = ap.parse_args()
override = {int(k): v for k, v in (t.split('=', 1) for t in a.text)}
key, voice = env()
if a.voice:
    voice, OUT = a.voice, OUT / a.voice[:8]
OUT.mkdir(parents=True, exist_ok=True)
for i, (t0, t1, text) in enumerate(LINES, 1):
    if a.lines and i not in a.lines:
        continue
    text = override.get(i, text)
    for take in range(a.first_take, a.first_take + a.takes):
        s = None
        for attempt in range(3):  # Fish 偶尔直接断开连接，重试两次
            try:
                s = trim(tts(text, key, voice, a.model)); break
            except urllib.error.HTTPError as e:
                print(f'{i:02d}-t{take} HTTP {e.code} {e.read()[:600]!r}', flush=True); break
            except (urllib.error.URLError, ConnectionError, TimeoutError) as e:
                print(f'{i:02d}-t{take} 重试 {attempt + 1}: {e}', flush=True)
        if s is None:
            continue
        path = OUT / f'{i:02d}-t{take}.wav'
        with wave.open(str(path), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100)
            w.writeframes(struct.pack(f'<{len(s)}h', *s))
        dur, room = len(s) / 44100, t1 - t0
        print(f'{i:02d}-t{take}  {dur:4.2f}s / {room:.2f}s  {"OK" if dur <= room else f"超 {dur - room:.2f}s":8} {text}', flush=True)
