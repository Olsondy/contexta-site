"""v5 60 秒全片的声音（python3 film-audio.py [marimba|bounce|funk|house|pop]，默认 marimba 为原版）：开场音效对齐 film.html 前 13 秒，之后 112 拍律动贯穿，音效逐个对齐 film.html 的时间轴。
只用 Python 标准库。输出 out/audio/film-audio.wav（其他风格为 film-audio-<风格>.wav）。
"""
import math, random, struct, sys, wave
from pathlib import Path

FS = 44100
BPM = 112; BEAT = 60 / BPM; BAR = BEAT * 4; T0 = 9.45
S = lambda i: T0 + i * BAR
LEN = round(S(22) + 4.0, 2)
N = int(LEN * FS)
L = [0.0] * N; R = [0.0] * N; VERB = [0.0] * N
rng = random.Random(5)
STYLE = sys.argv[1] if len(sys.argv) > 1 else 'marimba'  # marimba = 原版；bounce / funk / house / pop 为 v4 风格律动
ORIG = STYLE == 'marimba'

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

def add(sig, t, gain=1.0, pan=0.5, send=0.0):
    s = int(t * FS); gl = math.cos(pan * math.pi / 2) * gain; gr = math.sin(pan * math.pi / 2) * gain
    for k, v in enumerate(sig):
        n = s + k
        if n >= N: break
        if n < 0: continue
        L[n] += v * gl; R[n] += v * gr
        if send: VERB[n] += v * gain * send

def damped(freq, amp, decay_s, n):
    if freq >= FS / 2: return [0.0] * n
    w = 2 * math.pi * freq / FS; r = math.exp(-1 / (decay_s * FS)); c = 2 * r * math.cos(w); r2 = r * r
    y1, y2 = amp * math.sin(w), 0.0; out = [0.0] * n
    for k in range(1, n):
        y = c * y1 - r2 * y2 if k > 1 else y1; out[k] = y; y2, y1 = (y1, y) if k > 1 else (y2, y1)
    return out

def mallet(midi, partials, dur, attack=0.002):
    n = int(dur * FS); f = hz(midi); out = [0.0] * n
    for ratio, amp, dec in partials:
        for k, v in enumerate(damped(f * ratio, amp, dec, n)): out[k] += v
    a = max(1, int(attack * FS))
    for k in range(min(a, n)): out[k] *= k / a
    rel = int(0.04 * FS)
    for k in range(min(rel, n)): out[n - 1 - k] *= k / rel
    return out

MARIMBA = [(1, 1.0, 0.45), (3.93, 0.3, 0.1), (9.2, 0.06, 0.03)]
GLOCK = [(1, 1.0, 1.4), (2.76, 0.3, 0.4), (5.40, 0.14, 0.15)]
PIANO = [(1, 1.0, 1.6), (2.0, 0.35, 0.9), (3.0, 0.15, 0.5), (4.0, 0.08, 0.3)]

def noise(dur, lp=0.5, hp=0.0, env=lambda x: (1 - x) ** 3):
    n = int(dur * FS); out = [0.0] * n; a = b = 0.0
    for k in range(n):
        a += lp * (rng.uniform(-1, 1) - a); b += hp * (a - b); out[k] = (a - b) * env(k / n)
    return out

def tick(f=3200, d=0.006): return damped(f, 1.0, d, int(0.03 * FS))

def bubble(f0=1100, f1=520, dur=0.07):  # 卡片飞入的“啵”
    n = int(dur * FS); out = []; ph = 0.0
    for k in range(n):
        x = k / n; f = f0 * (f1 / f0) ** x; ph += 2 * math.pi * f / FS
        out.append(math.sin(ph) * math.sin(math.pi * x) ** .7 * (1 - x))
    return out

def whoosh(dur, up=True, bright=0.5):
    n = int(dur * FS); out = [0.0] * n; a = 0.0
    for k in range(n):
        x = k / n; c = 0.02 + bright * (x if up else 1 - x)
        a += c * (rng.uniform(-1, 1) - a); out[k] = a * (x ** 2.2 if up else (1 - x) ** 1.5) * (1 - (x if up else 0) ** 40)
    return out

def scratch(dur=0.45):
    n = int(dur * FS); out = [0.0] * n; a = b = 0.0
    for k in range(n):
        a += 0.75 * (rng.uniform(-1, 1) - a); b += 0.18 * (a - b)
        out[k] = (a - b) * (0.6 + 0.4 * math.sin(k / FS * 2 * math.pi * 31)) * math.sin(math.pi * k / n)
    return out

def kick():
    n = int(0.32 * FS); out = []; ph = 0.0
    for k in range(n):
        t = k / FS; f = 48 + 80 * math.exp(-t / 0.03); ph += 2 * math.pi * f / FS
        out.append(math.sin(ph) * math.exp(-t / 0.12))
    return out

def clap():
    out = [0.0] * int(0.22 * FS)
    for off, d in ((0, .02), (.01, .02), (.021, .17)):
        s = int(off * FS)
        for k, v in enumerate(noise(d, .6, .08)):
            if s + k < len(out): out[s + k] += v
    return out

def pizz(midi, dur=0.5, decay=0.985):
    f = hz(midi); n = max(2, int(round(FS / f))); buf = [rng.uniform(-1, 1) for _ in range(n)]
    for _ in range(4): buf = [(buf[i] + buf[i - 1]) * .5 for i in range(n)]
    out, i = [], 0
    for _ in range(int(dur * FS)):
        j = (i + 1) % n; v = decay * .5 * (buf[i] + buf[j]); out.append(buf[i]); buf[i] = v; i = j
    return out

def pad(midis, dur, att=1.0, rel=1.0, gain=1.0):
    n = int(dur * FS); out = [0.0] * n
    for m in midis:
        for det in (-.002, .0021):
            w = 2 * math.pi * hz(m) * (1 + det) / FS; c = 2 * math.cos(w); y1 = math.sin(rng.uniform(0, 6)); y2 = math.sin(math.asin(y1) - w)
            for k in range(n): y = c * y1 - y2; out[k] += y; y2, y1 = y1, y
    A, Rl = int(att * FS), int(rel * FS); g = gain / (len(midis) * 2); lp = 0.0
    for k in range(n):
        lp += .06 * (out[k] - lp); out[k] = lp * min(1, k / A) * min(1, (n - k) / Rl) * g
    return out

def click(f=2400): return damped(f, 1.0, .004, int(.02 * FS))
def slap():  # 词卡落桌
    out = noise(.09, .5, .05, lambda x: (1 - x) ** 4); low = damped(110, 1.0, .05, len(out))
    return [a * .7 + b * .8 for a, b in zip(out, low)]
def swish(d=.3, up=True): return whoosh(d, up, .7)

# ---------------- 第 1–2 镜 ----------------
if ORIG:
    add(pad([57, 64, 71], 5.0, att=2.5, rel=.4, gain=1.6), 0.0, .35, .5, .3)
    for i, (t, m) in enumerate(zip([0.25, 0.6, 1.0, 1.38], [69, 72, 76, 74])):
        add(mallet(m, PIANO, 1.6), t, .32, .45 + i * .03, .35)
# 「今日已背」计数：与 film.html 的 CT(k) 同一公式，越跳越快、音高缓升
CN = 44
for k in range(1, CN + 1):
    add(tick(2400 + k * 28), 1.0 + 3.4 * (k / CN) ** .55, .1 + k / CN * .08, .35 + (k % 5) * .07)
for i, t in enumerate([1.15, 1.45, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0, 3.2, 3.4]):
    add(bubble(1000 + (i % 4) * 140, 480 + (i % 3) * 60), t + .05, .32, .15 + (i * .37) % .7, .2)
if ORIG:
    for b in range(int(4.4 / .5)): add(tick(1500, .02), b * .5, .12, .5)
add(whoosh(.85, True, .6), 4.25, .55, .5, .25)
add(mallet(84, GLOCK, 1.4), 5.3, .3, .55, .4); add(mallet(79, GLOCK, 1.6), 5.42, .26, .5, .4)
add(mallet(62, MARIMBA, .7), 6.05, .3, .6, .1); add(mallet(63, MARIMBA, .7), 6.12, .22, .6, .1)
for t, m in zip([6.45, 6.95, 7.45], [76, 72, 69]): add(mallet(m, PIANO, 1.8), t, .3, .5, .4)
add(pad([57, 60, 64], 3.2, att=.6, rel=1.0, gain=1.4), 6.2, .3, .5, .3)
add(scratch(.5), 7.95, .38, .62)
add(whoosh(.7, True, .45), 8.75, .35, .5, .4)
add(bubble(500, 1400, .09), 9.45, .45, .5, .2)
for k, m in enumerate([84, 88, 91, 96]): add(mallet(m, GLOCK, 1.4), 9.55 + k * .07, .24, .3 + k * .14, .5)
add(bubble(1800, 2400, .04), 10.2, .25, .4)
add(whoosh(.35, False, .5), 11.9, .25, .55)

# ---------------- 律动：品牌出场到落版前，按段落增减 ----------------
if ORIG:
    C, G_, Am, Fm = ([60, 64, 67], 48), ([55, 59, 62, 67], 43), ([57, 60, 64], 45), ([53, 57, 60, 65], 41)
    CYCLE = [C, G_, Am, Fm]
    LEAD = [[(0, 79), (1.5, 76), (2, 74), (3, 72)], [(0, 76), (1, 79), (1.5, 81), (3, 79)], [(0, 72), (.5, 74), (1, 76), (2.5, 79)], [(0, 81), (1.5, 79), (2, 76), (3.5, 74)]]
    for bar in range(22):
        t_bar = S(bar)
        dark = bar in (16, 17); quiet = bar == 18; half = bar in (19, 20); peak = bar in (10, 11); last = bar == 21
        for h in range(2):
            ch, root = ([Fm, G_][h] if last else CYCLE[(bar * 2 + h) % 4]); t = t_bar + h * 2 * BEAT
            if quiet: continue
            for q in range(2):
                tb = t + q * BEAT
                if not dark: add(kick(), tb, (.5 if q == 0 else .3) * (.7 if half else 1), .5)
                add(pizz(root if q == 0 else root + 7), tb, .45 * (.6 if dark else 1), .45)
                add(noise(.05, .9, .4, lambda x: math.sin(math.pi * min(1, x * 1.6)) * (1 - x)), tb + BEAT / 2, .12 * (.5 if dark else 1), .7)
                if bar >= 3 and not dark:  # 产品段起加一层闭镲
                    for e in ((0, .5) if not peak else (0, .25, .5, .75)):
                        add(noise(.03, .95, .6, lambda x: (1 - x) ** 3), tb + e * BEAT, .05, .62)
            if not dark and not half: add(clap(), t + BEAT, .22, .55, .1)
            if half and h == 1: add(clap(), t + BEAT, .16, .55, .1)
            for e in range(4 if not peak else 8):
                step = BEAT / 2 if not peak else BEAT / 4
                add(mallet(ch[e % len(ch)] + (12 if not dark else 0), MARIMBA, .5), t + e * step, (.2 + (e == 0) * .08) * (.75 if dark else 1), .35 + (e % 2) * .3, .08 + dark * .15)
        if 2 <= bar <= 15 and bar % 2 == 0:  # 每个产品镜头第一小节一句马林巴旋律
            for off, m in LEAD[(bar // 2) % 4]: add(mallet(m, MARIMBA, .6), t_bar + off * BEAT, .16, .62, .15)
        if dark or quiet or half:
            chs = [CYCLE[(bar * 2) % 4][0]] if not last else [Fm[0]]
            add(pad([m - 12 for m in chs[0]] + chs[0][:2], BAR + .4, att=.5, rel=.6, gain=1.2), t_bar, .28, .5, .4)
# ---------------- v4 风格的律动（--style）：四拍底鼓、反拍闭镲、八度跳跃贝斯、切分和弦；全部 C 大调音阶内，与上面音效的钟琴不打架 ----------------
_MEMO = {}
def memo(key, fn):
    if key not in _MEMO: _MEMO[key] = fn()
    return _MEMO[key]

def kick4(f0=55, depth=110, dec=10, dur=.32):
    def mk():
        n = int(dur * FS); out = []; ph = 0.0
        for kk in range(n):
            tt = kk / FS; ph += 2 * math.pi * (f0 + depth * math.exp(-tt * 30)) / FS; out.append(math.sin(ph) * math.exp(-tt * dec))
        return out
    return memo(('k', f0, depth, dec, dur), mk)

def hat4(dur=.05, dec=80, v=0):
    def mk():
        r = random.Random(100 + v); n = int(dur * FS); out = []; prev = 0.0
        for kk in range(n):
            x = r.uniform(-1, 1); out.append((x - prev) * math.exp(-kk / FS * dec)); prev = x
        return out
    return memo(('h', dur, dec, v), mk)

def clap4(v=0):
    def mk():
        r = random.Random(200 + v); out = [0.0] * int(.2 * FS); y = 0.0
        for off in (0, .011, .022):
            s0 = int(off * FS); y = 0.0
            for kk in range(len(out) - s0):
                y += .45 * (r.uniform(-1, 1) - y); out[s0 + kk] += y * math.exp(-kk / FS / (.008 if off < .02 else .06))
        return out
    return memo(('c', v), mk)

def pluck4(midi, dur=.3, dec=12):
    def mk():
        f = hz(midi); n = int(dur * FS)
        return [math.exp(-kk / FS * dec) * (math.sin(2 * math.pi * f * kk / FS) + .35 * math.sin(4 * math.pi * f * kk / FS) + .12 * math.sin(6 * math.pi * f * kk / FS)) * min(1, kk / 40) for kk in range(n)]
    return memo(('p', midi, dur, dec), mk)

def bell4(midi, dur=.7, dec=.22):
    def mk():
        f = hz(midi); n = int(dur * FS)
        return [min(1, kk / 200) * math.exp(-kk / FS / dec) * (math.sin(2 * math.pi * f * kk / FS) + .25 * math.sin(4 * math.pi * f * kk / FS) + .08 * math.sin(6 * math.pi * f * kk / FS)) for kk in range(n)]
    return memo(('b', midi, dur, dec), mk)

def rhodes(midi, dur=.9, dec=.5):  # 电钢：衰减的 FM 音
    def mk():
        f = hz(midi); n = int(dur * FS)
        return [min(1, kk / 120) * math.exp(-kk / FS / dec) * math.sin(2 * math.pi * f * kk / FS + 1.6 * math.exp(-kk / FS / .12) * math.sin(2 * math.pi * f * kk / FS)) for kk in range(n)]
    return memo(('r', midi, dur, dec), mk)

def piano4(midi, dur=.6): return memo(('pi', midi, dur), lambda: mallet(midi, PIANO, dur))

def shaker(v=0):
    def mk():
        r = random.Random(300 + v); n = int(.06 * FS); out = []; a = b = 0.0
        for kk in range(n):
            a += .9 * (r.uniform(-1, 1) - a); b += .3 * (a - b); x = kk / n; out.append((a - b) * math.sin(math.pi * min(1, x * 3)) * (1 - x) ** 2)
        return out
    return memo(('s', v), mk)

def tape_stop(midis, dur=.6):  # 磁带急停：和弦音高与音量一起往下掉
    n = int(dur * FS); out = [0.0] * n
    for m in midis:
        ph = 0.0
        for kk in range(n):
            x = kk / n; ph += 2 * math.pi * hz(m) * (1 - x) ** 1.6 / FS; out[kk] += math.sin(ph) * (1 - x) ** .8 / len(midis)
    return out

PUMP = []  # (起点, 时长, 采样)：铺底按底鼓压缩（pop 风格）
def pumped(sig, t, gain, pan=.5): PUMP.append((sig, t, gain, pan))

CH = {'C': (36, [60, 64, 67]), 'G': (43, [59, 62, 67]), 'Am': (45, [57, 60, 64]), 'F': (41, [57, 60, 65]), 'Dm7': (38, [57, 60, 65]),
      'G7': (43, [59, 62, 65]), 'Cmaj7': (36, [59, 64, 67]), 'Am7': (45, [55, 60, 64]), 'Em': (40, [59, 64, 67])}
STYLES = {
    # 最接近 v4：C Am F G，四拍底鼓 + 跳跃八度贝斯 + 0.75 拍的切分和弦，钟琴点旋律
    'bounce': dict(prog=['C', 'Am', 'F', 'G'], kick=(0, 1, 2, 3), clap=(1, 3), bass=((0, 0), (.5, 12), (1, 0), (1.5, 12), (2, 0), (2.5, 12), (3, 0), (3.5, 12)), stab=(.75, 2.75), voice='pluck', lead='bell'),
    # 放克：Dm7 G7 Cmaj7 Am7，切分底鼓、十六分沙锤、电钢和弦
    'funk': dict(prog=['Dm7', 'G7', 'Cmaj7', 'Am7'], kick=(0, .75, 2, 2.5), clap=(1, 3), bass=((0, 0), (.75, 12), (1.5, 7), (2, 0), (2.5, 12), (3.25, 10), (3.5, 12)), stab=(0, 1.75, 2.5, 3.25), voice='rhodes', lead='rhodes', sixteen=True),
    # 钢琴浩室：F C G Am，反拍贝斯、钢琴切分和弦，更亮
    'house': dict(prog=['F', 'C', 'G', 'Am'], kick=(0, 1, 2, 3), clap=(1, 3), bass=((.5, 0), (1.5, 0), (2.5, 0), (3.5, 12)), stab=(0, .75, 1.75, 2.5, 3.25), voice='piano', lead='piano', openhat=True),
    # 轻快流行：Am F C G，半拍感底鼓、十六分琶音、随底鼓起伏的铺底
    'pop': dict(prog=['Am', 'F', 'C', 'G'], kick=(0, 1.5, 2.5), clap=(1, 3), bass=((0, 0), (1.5, 0), (2.5, 0), (3, 12)), stab=(), voice='pluck', lead='bell', arp=True, pump=True),
}

def chord_note(midi, style, dur, gain, t, pan, send=.1):
    if style == 'piano': add(piano4(midi, dur), t, gain * 1.6, pan, send)
    elif style == 'rhodes': add(rhodes(midi, dur + .3), t, gain * 1.5, pan, send)
    else: add(pluck4(midi + 12, dur, 16), t, gain, pan, send)

def style_bar(sty, t_bar, chord, lvl):
    """lvl: drums / hats / clap / bass / stab / pad / arp / peak 各开关与音量"""
    root, tones = CH[chord]
    for b in sty['kick']:
        if lvl.get('kick'): add(kick4(), t_bar + b * BEAT, .5 * lvl['kick'], .5)
    for b in sty['clap']:
        if lvl.get('clap'): add(clap4(int(b)), t_bar + b * BEAT, .2 * lvl['clap'], .48, .12)
    if lvl.get('hat'):
        for q in range(4):
            tb = t_bar + q * BEAT
            if sty.get('openhat'): add(hat4(.18, 22, q), tb + BEAT / 2, .1 * lvl['hat'], .62, .05)
            else: add(hat4(.05, 80, q), tb + BEAT / 2, .1 * lvl['hat'], .65)
            add(hat4(.03, 110, q + 4), tb, .04 * lvl['hat'], .35)
            if sty.get('sixteen') or lvl.get('peak'):
                for e in (.25, .75): add(shaker(q * 2 + int(e * 4)), tb + e * BEAT, .07 * lvl['hat'], .7)
    if lvl.get('bass'):
        for b, iv in sty['bass']:
            add(pluck4(root + 12 + iv, .3, 12 if iv == 0 else 14), t_bar + b * BEAT, (.3 if iv == 0 else .17) * lvl['bass'], .5)
    if lvl.get('stab'):
        for b in sty['stab']:
            for j, mm in enumerate(tones): chord_note(mm, sty['voice'], .28, .07 * lvl['stab'], t_bar + b * BEAT, .3 + j * .2)
        if lvl.get('peak') and sty['stab']:  # 快切段：补一层反拍和弦
            for b in (.5, 1.5, 2.5, 3.5):
                for j, mm in enumerate(tones): chord_note(mm + 12, 'pluck', .18, .035 * lvl['stab'], t_bar + b * BEAT, .25 + j * .25, .15)
    if lvl.get('arp') and sty.get('arp'):
        seq = tones + [tones[0] + 12, tones[1] + 12]
        for e in range(16 if lvl.get('peak') else 8):
            st = BEAT / 4 if lvl.get('peak') else BEAT / 2
            add(pluck4(seq[e % len(seq)] + 12, .2, 18), t_bar + e * st, .07 * lvl['arp'], .3 + (e % 3) * .2, .2)
    if lvl.get('pad'):
        sig = pad([root + 12] + tones, BAR + .3, att=.3, rel=.5, gain=1.0)
        (pumped if sty.get('pump') else lambda s_, t_, g_, p_=.5: add(s_, t_, g_, p_, .35))(sig, t_bar, .22 * lvl['pad'])

def style_groove(name):
    sty = STYLES[name]; prog = sty['prog']
    LEADS = [[(0, 79), (1.5, 76), (2, 74), (3, 72)], [(0, 76), (1, 79), (1.5, 81), (3, 79)], [(0, 72), (.5, 74), (1, 76), (2.5, 79)], [(0, 81), (1.5, 79), (2, 76), (3.5, 74)]]
    # 开场：从 T0 往前倒推的小节格，0.3 秒起轻律动，4.25 磁带急停（卡片被吸走）
    for i in range(-5, 0):
        t_bar = S(i)
        if t_bar + BAR < .3: continue
        lvl = dict(kick=.8, hat=.8, clap=.7, bass=.85, stab=.9, arp=.7)
        style_bar_clipped(sty, t_bar, prog[i % 4], lvl, .3, 4.25)
    add(tape_stop([CH[prog[(-1) % 4]][0] + 24] + CH[prog[(-1) % 4]][1], .7), 4.25, .3, .5, .2)
    # 品牌出场到落版前
    for bar in range(22):
        t_bar = S(bar); chord = prog[bar % 4]
        if bar == 0: lvl = dict(kick=.9, bass=.9, stab=.8, pad=.6, arp=.6)                    # 品牌：先进底鼓和贝斯
        elif bar == 1: lvl = dict(kick=1, hat=.8, clap=.8, bass=1, stab=.9, pad=.6, arp=.8)
        elif bar in (10, 11): lvl = dict(kick=1, hat=1.1, clap=1, bass=1, stab=1, pad=.5, arp=1, peak=1)   # 快切
        elif bar in (16, 17): lvl = dict(bass=.55, stab=.5, pad=1.1, arp=.5)                 # 深色：抽掉鼓
        elif bar == 18: lvl = dict(pad=.9)                                                    # 回扣：只留铺底
        elif bar in (19, 20): lvl = dict(kick=.6, clap=.5, bass=.7, stab=.6, pad=.9, arp=.6)
        elif bar == 21: lvl = dict(kick=.8, hat=.8, clap=.7, bass=.9, stab=.9, pad=.8, arp=.8)
        else: lvl = dict(kick=1, hat=1, clap=1, bass=1, stab=1, pad=.45, arp=.9)
        if bar == 21:  # 落版前一小节：F → G 上推
            style_bar_clipped(sty, t_bar, 'F', lvl, t_bar, t_bar + 2 * BEAT); style_bar_clipped(sty, t_bar, 'G', lvl, t_bar + 2 * BEAT, t_bar + BAR)
            for kk in range(8): add(clap4(kk % 2), t_bar + 2 * BEAT + kk * BEAT / 4, .05 + kk * .02, .5)   # 军鼓式推进
        else:
            style_bar(sty, t_bar, chord, lvl)
        if 2 <= bar <= 15 and bar % 2 == 0:  # 每个产品镜头第一小节一句旋律
            for off, mm in LEADS[(bar // 2) % 4]:
                tt = t_bar + off * BEAT
                if sty['lead'] == 'piano': add(piano4(mm + 12, .9), tt, .2, .62, .3)
                elif sty['lead'] == 'rhodes': add(rhodes(mm, 1.0), tt, .2, .62, .3)
                else: add(bell4(mm + 12, .8), tt, .13, .62, .35)

def style_bar_clipped(sty, t_bar, chord, lvl, lo, hi):
    """只保留 [lo, hi) 时间窗内的音符：先渲染到临时缓冲再拷回"""
    global L, R, VERB
    sL, sR, sV = L, R, VERB
    L, R, VERB = [0.0] * N, [0.0] * N, [0.0] * N
    style_bar(sty, t_bar, chord, lvl)
    a0, a1 = max(0, int(lo * FS)), min(N, int((hi + .5) * FS))
    cut = int(hi * FS)
    for i in range(a0, a1):
        g = 1.0 if i < cut else max(0.0, 1 - (i - cut) / (.06 * FS))
        sL[i] += L[i] * g; sR[i] += R[i] * g; sV[i] += VERB[i] * g
    L, R, VERB = sL, sR, sV

if not ORIG:
    style_groove(STYLE)
    for sig, t, gain, pan in PUMP:  # 铺底随每拍底鼓下压
        s0 = int(t * FS); gl = math.cos(pan * math.pi / 2) * gain; gr = math.sin(pan * math.pi / 2) * gain
        for kk, v in enumerate(sig):
            i = s0 + kk
            if i >= N: break
            ph = ((i / FS - T0) / BEAT) % 1; pm = 1 - .65 * math.exp(-ph * BEAT / .09)
            L[i] += v * gl * pm; R[i] += v * gr * pm; VERB[i] += v * gain * .2

# ---------------- 产品镜头音效 ----------------
c, a, w, n, m, d, y, k, q, e = (S(i) for i in (2, 4, 6, 8, 10, 12, 14, 16, 18, 22))
add(whoosh(.5, True, .55), c - .35, .3, .65, .2)                       # 手机入场
add(click(), c + .85, .28, .62); add(swish(.32), c + 1.05, .3, .6, .2)  # 轻点 + 原位展开
add(bubble(520, 1250, .08), c + 2.15, .35, .3, .2); add(scratch(.35), c + 2.85, .2, .35)
for tt in (a, w, n, y): add(whoosh(.45, True, .5), tt - .3, .22, .5, .15)  # 镜头间手机换位
add(bubble(600, 1300, .08), a + .75, .32, .6, .2); add(click(2000), a + 1.6, .3, .6)
add(mallet(88, GLOCK, 1.0), a + 1.75, .16, .55, .4); add(mallet(91, GLOCK, 1.0), a + 1.85, .14, .6, .4)
add(click(), w + .85, .28, .55); add(mallet(50, MARIMBA, .6), w + .95, .4, .55, .1); add(mallet(51, MARIMBA, .5), w + 1.0, .25, .55)  # 选错：闷一声
add(mallet(84, GLOCK, 1.4), w + 1.12, .3, .5, .4); add(mallet(88, GLOCK, 1.4), w + 1.2, .26, .5, .4)                                 # 选对：叮
add(bubble(520, 1250, .08), w + 1.65, .32, .3, .2)
add(swish(.3, False), n + 1.85, .3, .25, .15); add(swish(.3, False), n + 2.05, .3, .75, .15)                                          # 两张对比卡滑出
for i in range(4):
    add(slap(), m + i * 2 * BEAT, .5, .4 + i * .07, .15); add(mallet([79, 81, 84, 86][i], GLOCK, .8), m + i * 2 * BEAT + BEAT, .14, .6, .35)
add(whoosh(.5, True, .55), d - .45, .28, .6, .2); add(bubble(450, 1100, .1), d + .55, .4, .55, .2)
add(noise(.5, .95, .5, lambda x: (1 - x) ** 2 * min(1, x * 30)), d + .8, .2, .5, .3)                                                  # 彩屑
for i, mm in enumerate([72, 74, 76, 79, 81, 84, 88]): add(mallet(mm, GLOCK, 1.2), d + .8 + i * .07, .2, .3 + i * .07, .4)              # 上行音阶
add(bubble(1500, 2100, .05), d + 1.2, .22, .7); add(bubble(1800, 2400, .04), d + 1.62, .16, .7)
for i in range(7): add(tick(1800 + i * 160, .01), y + .55 + i * .13, .2, .3 + i * .05, .1)                                           # 目标刻度点亮
add(bubble(520, 1250, .08), y + 1.55, .3, .6, .2); add(bubble(560, 1350, .08), y + 1.73, .28, .7, .2)
add(whoosh(.4, False, .5), k - .25, .25, .3); add(bubble(600, 1300, .08), k - .05, .3, .5, .2)
add(click(1600), k + .65, .45, .5); add(click(1100), k + .72, .3, .5)                                                                 # 开关“咔”
add(whoosh(.9, False, .35), k + .75, .3, .5, .4)
add(whoosh(.6, True, .45), k + 1.1, .25, .5, .3)
for i, mm in enumerate([96, 91, 100, 93]): add(mallet(mm, GLOCK, 1.6), k + 1.4 + i * .23, .08, .2 + i * .2, .6)                      # 星星

# ---------------- 回扣 ----------------
add(whoosh(.6, False, .35), q - .3, .2, .5, .3)
add(mallet(84, GLOCK, 1.4), q + .45, .3, .55, .4); add(mallet(79, GLOCK, 1.6), q + .57, .26, .5, .4)   # 同一声“叮咚”
add(scratch(.35), q + 1.9, .18, .4); add(mallet(79, GLOCK, 1.2), q + 2.0, .2, .6, .4)
add(bubble(700, 1500, .07), q + 2.25, .28, .45, .2)
add(swish(.25), q + 3.15, .3, .7, .15); add(bubble(400, 900, .09), q + 3.3, .38, .7, .2)               # 发送
for t, mm in zip([q + 4.9, q + 5.4], [69, 72]): add(mallet(mm, PIANO, 1.8), t, .3, .5, .4)              # 上行两音，对应开头的下行
add(mallet(76, PIANO, 2.2), q + 5.95, .3, .5, .45); add(scratch(.45), q + 5.95, .2, .6)
add(whoosh(1.2, True, .6), e - 1.2, .4, .5, .35)                                                     # 起势进落版

# ---------------- 落版 ----------------
for i in range(3): add(bubble(500 + i * 120, 1400 + i * 150, .09), e + .05 + i * .12, .38, .3 + i * .2, .2)
for kk, mm in enumerate([84, 88, 91, 96, 100]): add(mallet(mm, GLOCK, 1.6), e + .35 + kk * .07, .2, .25 + kk * .12, .5)
add(kick(), e, .55, .5); add(pizz(36, 1.4, .995), e, .5, .45)
add(mallet(72, GLOCK, 3.0), e, .28, .5, .5); add(mallet(60, PIANO, 3.5), e, .35, .5, .4); add(mallet(64, PIANO, 3.5), e + .02, .3, .45, .4); add(mallet(67, PIANO, 3.5), e + .04, .3, .55, .4)
add(pad([48, 55, 64, 67, 74], 4.0, att=.05, rel=2.6, gain=1.4), e, .32, .5, .4)

# ---------------- 混响 + 输出 ----------------
def reverb(x):
    out = [0.0] * len(x)
    for dd, g in ((0.0347, 0.8), (0.0419, 0.79), (0.0461, 0.78), (0.0503, 0.77)):
        dd = int(dd * FS); buf = [0.0] * dd; i = 0; lp = 0.0
        for nn, xn in enumerate(x):
            yv = buf[i]; lp += 0.45 * (yv - lp); buf[i] = xn + lp * g; out[nn] += yv; i = (i + 1) % dd
    for dd, g in ((0.0051, 0.7), (0.0017, 0.7)):
        dd = int(dd * FS); buf = [0.0] * dd; i = 0; y2 = [0.0] * len(out)
        for nn, xn in enumerate(out):
            bv = buf[i]; yv = -g * xn + bv; buf[i] = xn + g * yv; y2[nn] = yv; i = (i + 1) % dd
        out = y2
    return out

wet = reverb(VERB); dl = int(0.012 * FS)
mL = [L[i] + wet[i] * .2 for i in range(N)]; mR = [R[i] + (wet[i - dl] if i >= dl else 0) * .2 for i in range(N)]
fade = int(1.2 * FS)
for kk in range(fade): mL[N - 1 - kk] *= kk / fade; mR[N - 1 - kk] *= kk / fade
pk = max(max(map(abs, mL)), max(map(abs, mR))) or 1; g = .9 / pk
out = Path(__file__).resolve().parent / 'out' / 'audio' / ('film-audio.wav' if ORIG else f'film-audio-{STYLE}.wav'); out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), 'wb') as wv:
    wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(FS)
    wv.writeframes(b''.join(struct.pack('<hh', int(x * g * 32767), int(z * g * 32767)) for x, z in zip(mL, mR)))
print('wrote', out, LEN)
