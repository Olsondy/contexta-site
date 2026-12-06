// 从 contexta-client 已实施的原型截取宣传片手机屏幕（录屏到位前的占位画面）。
// 用法：PW_CORE=<playwright-core> node capture-screens.js
// 内容全部来自 content.json（本地开发库「托福·综合词汇」发布快照的导出），不再使用原型的占位数据。
// 首页与今日页用 home/word-group-deck 的手机外壳，答题与解析用 practice/question-report；
// 底部菜单换成当前小程序的图标与续做按钮。动画以慢放录制，再按 60fps 重采样成序列帧。
const { chromium } = require(process.env.PW_CORE || 'playwright-core')
const fs = require('fs'), path = require('path')
const CLIENT = path.resolve(__dirname, '../../../contexta-client')
const PROTO = path.join(CLIENT, 'resources/prototypes')
const OUT = path.join(__dirname, 'screens')
const FONT = path.join(CLIENT, 'resources/fonts/full')
const TAB = path.join(CLIENT, 'src/static/tabbar')
const COVER = path.resolve(__dirname, '../../../contexta-server/public/wordbook-covers/focused-practice-thumb.webp')
const C = JSON.parse(fs.readFileSync(path.join(__dirname, 'content.json'), 'utf8'))
fs.mkdirSync(OUT, { recursive: true })

// ---------- 真实内容 ----------
const WORD = 'deposit'
const D = C.words[WORD]
const PRIO = { high: 3, medium: 2, low: 1 }
const POS = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.' }
const GROUP = ['settle', 'establish', 'deposit', 'vary'].map(w => ({ w, prio: PRIO[C.priorities[w]], pos: POS[C.words[w].card.senses[0].partOfSpeech], mean: C.words[w].card.senses[0].definitionZh, saved: w === 'vary' }))
// 押金义的语境词义题：先误选最强迷惑项 A，正确答案 D
const QZ = D.questions.find(q => q.focus === 'vocabulary_in_context' && q.context.text.en.includes('telescope'))
const QI = QZ.options.findIndex(o => o.optionId === QZ.answerOptionId)
const QX = QZ.options.findIndex(o => o.optionId === QZ.distractorComparison.distractorOptionId)
const mark = (s, w) => s.replace(new RegExp(`\\b(${w})\\b`), '<span class="hl">$1</span>')

const FONTS = `@font-face{font-family:"Tsanger YuYang";font-weight:400;src:url(file://${FONT}/tsanger-yuyang-W02-400.woff2)}
@font-face{font-family:"Tsanger YuYang";font-weight:500;src:url(file://${FONT}/tsanger-yuyang-W03-500.woff2)}
@font-face{font-family:"Tsanger YuYang";font-weight:700;src:url(file://${FONT}/tsanger-yuyang-W05-700.woff2)}`
const STATUS = `<span style="font:600 15px/1 Satoshi,sans-serif">9:41</span><span style="display:flex;gap:6px;align-items:center"><svg viewBox="0 0 18 11" width="18" height="11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx=".8"/><rect x="5" y="5" width="3" height="6" rx=".8"/><rect x="10" y="2.5" width="3" height="8.5" rx=".8"/><rect x="15" y="0" width="3" height="11" rx=".8"/></svg><svg viewBox="0 0 16 11" width="16" height="11" fill="currentColor"><path d="M8 2.2c2.4 0 4.6.9 6.2 2.5l1.2-1.2A10.4 10.4 0 0 0 8 .5 10.4 10.4 0 0 0 .6 3.5l1.2 1.2A8.7 8.7 0 0 1 8 2.2Zm0 3.4c1.5 0 2.8.6 3.8 1.5L13 5.9A7 7 0 0 0 8 3.9a7 7 0 0 0-5 2l1.2 1.2c1-.9 2.3-1.5 3.8-1.5Zm0 3.4c.6 0 1.1.2 1.5.6L8 11 6.5 9.6c.4-.4.9-.6 1.5-.6Z"/></svg><svg viewBox="0 0 26 12" width="26" height="12" fill="currentColor"><rect x=".5" y=".5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="2"/><path d="M24 4v4c.8-.3 1.3-1.1 1.3-2S24.8 4.3 24 4Z" opacity=".45"/></svg></span>`

// 当前小程序的一级导航：收藏、学习、续做（底座凸起，带角标）、今日、我的；选中项用实心图标 + 圆点
const NAV = (theme, sel) => {
  const item = (i, name) => `<div class="nav-item${sel === i ? ' sel' : ''}"><img src="file://${TAB}/${name}${sel === i && name === 'biceps-flexed' ? '-fill' : ''}-${theme}.png">${sel === i ? '<i class="ndot"></i>' : ''}</div>`
  return `${item(0, 'heart')}${item(1, 'biceps-flexed')}
  <img class="crest" id="crest" src="file://${TAB}/dock-crest-${theme}.png" alt="">
  <button class="centre prod" type="button" id="centre"><img src="file://${TAB}/clock-counter-clockwise-${theme}.png"><b class="pbadge">7</b></button>
  ${item(3, 'target')}${item(4, 'user')}`
}
const NAV_CSS = `.bottom-nav .nav-item img{width:23px;height:23px;display:block}
.bottom-nav .nav-item{position:relative}.bottom-nav .nav-item.sel::before{display:none!important}
.ndot{position:absolute;left:50%;bottom:3px;width:4px;height:4px;margin-left:-2px;border-radius:2px;background:#695018}
[data-ctxa-theme=dark] .ndot{background:#e8cca0}
.centre.prod{background:#eeebe3!important;color:inherit!important;box-shadow:none!important}
[data-ctxa-theme=dark] .centre.prod{background:#3b3932!important}
.centre.prod img{width:26px;height:26px;display:block}
.pbadge{position:absolute;top:-4px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#8c6d28;color:#fff;font:700 11px/18px Satoshi,sans-serif;text-align:center}
[data-ctxa-theme=dark] .pbadge{background:#d4b572;color:#252825}`

// 词卡展开页：按 WordDetailCard 的顺序（词、优先级、美英音标、全部义项、阅读出处、英文阅读、中文译文）
const PAGE = (() => {
  const c = D.card, r = c.reading
  return `<div class="pron"><b>美</b><span>${c.pronunciation.american}</span><button class="play" type="button">PLAY</button><b style="margin-left:8px">英</b><span>${c.pronunciation.british}</span><button class="play" type="button">PLAY</button></div>
    ${c.senses.map(s => `<div class="sense"><small>${POS[s.partOfSpeech]}</small><span>${s.definitionZh}</span></div>`).join('')}
    RHEAD
    <div class="reading"><h3>${r.title.en}</h3>${r.paragraphs.map(p => `<p class="en">${mark(p.textEn, WORD)}</p>`).join('')}
      <div class="zh"><h4>${r.title.zh}</h4>${r.paragraphs.map(p => `<p>${p.translationZh}</p>`).join('')}</div></div>`
})()

async function launch() {
  return chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--font-render-hinting=none', '--allow-file-access-from-files'] })
}
const shot = (el, name) => el.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 92 })
const fresh = dir => { fs.rmSync(path.join(OUT, dir), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, dir)) }
const relRect = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(), q = document.getElementById('phone').getBoundingClientRect(); return { x: Math.round(r.left - q.left + r.width / 2), y: Math.round(r.top - q.top + r.height / 2) } }, sel)

// 慢放录制：每帧记录页面时间，最后按 60fps 取最近的一帧
async function record(p, el, dir, ms, speed, trigger) {
  fresh(dir)
  const frames = []
  const t0 = await p.evaluate(trigger)
  for (;;) {
    const a = await p.evaluate('performance.now()'); const buf = await el.screenshot({ type: 'jpeg', quality: 92 }); const b = await p.evaluate('performance.now()')
    const t = ((a + b) / 2 - t0) / speed; frames.push({ t, buf }); if (t > ms / 1000) break
  }
  const n = Math.ceil(ms / 1000 * 60)
  for (let i = 0; i <= n; i++) {
    const want = i / 60, f = frames.reduce((x, y) => Math.abs(y.t - want) < Math.abs(x.t - want) ? y : x)
    fs.writeFileSync(path.join(OUT, dir, String(i).padStart(3, '0') + '.jpg'), f.buf)
  }
  return n + 1
}

// ---------- 首页（分组词卡）→ 轻触 deposit 原位展开；同一外壳再做今日页 ----------
async function deckPage(b, theme, sel) {
  const p = await b.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 2 })
  await p.goto('file://' + path.join(PROTO, 'home/word-group-deck/index.html'))
  await p.addStyleTag({ content: FONTS + NAV_CSS + `.phone{height:844px!important;box-shadow:none!important;border-radius:0!important}
.reading h3{font-size:16px;line-height:1.4;margin:0 0 6px}.reading .zh h4{margin:14px 0 8px;font-size:14px;line-height:1.4;color:var(--ctxa-ink-secondary)}
.sense+.sense{margin-top:4px}` })
  await p.evaluate(({ theme, status, nav, group, page, wb }) => {
    document.querySelector(`[data-theme="${theme}"]`).click()
    document.querySelector('.statusbar').innerHTML = status
    document.querySelector('.bottom-nav').innerHTML = nav
    W.splice(0, group.length, ...group)
    document.querySelector('.title .purpose').textContent = `${wb.purpose} · ${wb.name}`
    document.querySelector('.topbar .done').innerHTML = `完整学完 <b>36</b> / ${wb.size}`
    eval('window.fitTitle = ' + fitTitle.toString().replaceAll('TITLE_EN', JSON.stringify(wb.titleEn)))
    state.nudged = true
    const orig = window.pageHTML
    window.pageHTML = (d, j, n) => {
      const h = orig(d, j, n)
      if (d.w !== 'deposit') return h
      const play = h.match(/<button class="play"[^>]*>[\s\S]*?<\/button>/)[0], rhead = h.match(/<div class="rhead">[\s\S]*?<\/div><\/div>/)[0]
      const body = page.replaceAll('<button class="play" type="button">PLAY</button>', play).replace('RHEAD', rhead)
      return h.replace(/<div class="pron">[\s\S]*?<div class="pblur"/, body + '\n    <div class="pblur"').replace(/继续复习 · 1 \/ 4 题/, '开始学习 · 10 道题')
    }
    fitTitle(); deal(0, 'none')
  }, { theme, status: STATUS, nav: NAV(theme, sel), group: GROUP, page: PAGE, wb: C.wordbook })
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600)
  return p
}
const findCard = `[...document.querySelectorAll('.wcard')].find(c => c.textContent.includes('deposit'))`

async function home(b, theme) {
  const p = await deckPage(b, theme, 1)
  const ph = await p.$('#phone')
  await shot(ph, `home-${theme}.jpg`)
  const meta = { card: await p.evaluate(`(() => { const r = ${findCard}.getBoundingClientRect(), q = document.getElementById('phone').getBoundingClientRect(); return { x: Math.round(r.left - q.left + r.width / 2), y: Math.round(r.top - q.top + r.height / 2) } })()`) }
  if (theme === 'light') {
    meta.openFrames = await record(p, ph, 'open-light', 1000, 8, `(() => { state.speed = 8; document.getElementById('phone').style.setProperty('--speed', 8); openPage(${findCard}); return performance.now() })()`)
    await p.evaluate(() => { state.speed = 1; document.getElementById('phone').style.setProperty('--speed', 1) }); await p.waitForTimeout(2500)
  } else {
    await p.evaluate(`openPage(${findCard})`); await p.waitForTimeout(1500)
  }
  await shot(ph, `page-${theme}.jpg`)
  await p.close()
  return meta
}

// 今日页：按 pages/today 的结构（状态标题、11 段目标弧、今日获得、今日已学词本），导航选中「今日」
async function today(b, theme) {
  const p = await deckPage(b, theme, 3)
  await p.addStyleTag({ content: `#home>*:not(.tday){display:none!important}#home{justify-content:flex-start!important}
.tday{display:flex;flex-direction:column;gap:16px;padding:12px 16px 0;width:100%;box-sizing:border-box;color:var(--ctxa-ink)}
.tday .st{min-height:44px;display:flex;align-items:center;justify-content:space-between;padding:8px 4px 0}
.tday .st b{display:flex;align-items:center;gap:12px;font-size:19px;letter-spacing:-.02em}.tday .st b i{width:7px;height:7px;border-radius:50%;background:var(--ctxa-accent)}
.tday .st span{font-size:13px;color:var(--ctxa-ink-tertiary)}
.arc{position:relative;height:216px}.arc .sg{position:absolute;top:146px;left:50%;width:28px;height:44px;margin:-22px 0 0 -14px;border-radius:12px;background:var(--ctxa-surface-strong)}
.arc .sg.lit{background:var(--ctxa-accent)}
.arc .v{position:absolute;left:0;right:0;top:96px;display:flex;flex-direction:column;align-items:center;gap:4px}
.arc .v small{font-size:13px;color:var(--ctxa-ink-tertiary)}.arc .v div{display:flex;align-items:baseline;gap:6px}
.arc .v strong{font-size:48px;line-height:1;letter-spacing:-.03em}.arc .v em{font-style:normal;font-size:18px;color:var(--ctxa-ink-secondary)}.arc .v span{font-size:14px;color:var(--ctxa-ink-secondary)}
.entry{align-self:center;min-height:44px;display:flex;align-items:center;gap:6px;padding:0 16px;border-radius:999px;background:var(--ctxa-surface);font-size:14px;font-weight:700}
.entry svg{width:16px;height:16px;color:var(--ctxa-accent-strong)}
.hd2{display:flex;align-items:baseline;justify-content:space-between;padding:4px 4px 0}.hd2 b{font-size:17px}.hd2 span{font-size:13px;color:var(--ctxa-ink-secondary)}
.bento{display:flex;gap:10px}.bento>div{flex:1;display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:16px;background:var(--ctxa-surface)}
.bento>div.acc{background:var(--ctxa-surface-accent)}.bento small{font-size:12px;color:var(--ctxa-ink-tertiary)}.bento strong{font-size:36px;line-height:1.1}
.book{display:flex;gap:14px;padding:16px;border-radius:20px;background:var(--ctxa-surface)}
.book img{width:60px;height:76px;object-fit:cover;border-radius:2px 6px 6px 2px;flex:none}
.book .r{flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:10px}.book .t{display:flex;justify-content:space-between;align-items:flex-start}
.book .t b{display:block;font-size:16px}.book .t small{font-size:12px;color:var(--ctxa-ink-tertiary)}.book .t strong{font-size:22px}.book .t strong em{font-style:normal;font-size:12px;font-weight:400;color:var(--ctxa-ink-secondary);margin-left:3px}
.book .f{display:flex;gap:16px}.book .f div{display:flex;flex-direction:column;gap:2px}.book .f small{font-size:11px;color:var(--ctxa-ink-tertiary)}.book .f b{font-size:14px}` })
  const ph = await p.$('#phone')
  const n = 8
  fresh(`today-${theme}`)
  for (let k = 0; k < n; k++) {
    const lit = theme === 'light' ? k : n - 1, val = Math.round(lit / (n - 1) * 12)
    await p.evaluate(({ lit, val, cover, wb }) => {
      document.querySelector('.tday')?.remove()
      const tones = [1, .72, .86, .64, .92]
      document.getElementById('home').insertAdjacentHTML('beforeend', `<div class="tday">
        <div class="st"><b><i></i>今日目标</b><span>12月5日 周六</span></div>
        <div class="arc">${Array.from({ length: 11 }, (_, i) => `<div class="sg${i < lit ? ' lit' : ''}" style="transform:rotate(${-110 + i * 22}deg) translateY(-122px);${i < lit ? `opacity:${tones[i % 5]}` : ''}"></div>`).join('')}
          <div class="v"><small>答题进度</small><div><strong>${val}</strong><em>/ 20 题</em></div><span>还差 ${20 - val} 题</span></div></div>
        <div class="entry"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>每天 20 题 · 调整</div>
        <div class="hd2"><b>今日获得</b><span>今天共答 12 题</span></div>
        <div class="bento"><div class="acc"><small>积分</small><strong>+12</strong></div><div><small>XP</small><strong>+44</strong></div></div>
        <div class="hd2"><b>今日已学词本</b><span>1 本</span></div>
        <div class="book"><img src="file://${cover}"><div class="r"><div class="t"><div><b>${wb.name}</b><small>最近练习 09:24</small></div><strong>12<em>题</em></strong></div>
          <div class="f"><div><small>学完</small><b>2 词</b></div><div><small>XP</small><b>+44</b></div><div><small>积分</small><b>+12</b></div></div></div></div>
      </div>`)
    }, { lit, val, cover: COVER, wb: C.wordbook })
    await p.waitForTimeout(120)
    await ph.screenshot({ path: path.join(OUT, `today-${theme}`, String(k).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 92 })
    if (theme === 'dark') break
  }
  await p.close()
}

// ---------- 答题页：deposit 押金义的语境词义题；中文辅助、选项中文、逐项解析与最强迷惑项对比按 session 页结构补齐 ----------
async function question(b, theme) {
  const p = await b.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 2 })
  await p.goto('file://' + path.join(PROTO, `practice/question-report/index.html?variant=D&word=${WORD}&answer=pending${theme === 'dark' ? '&theme=dark' : ''}`))
  await p.addStyleTag({ content: FONTS + `.phone{box-shadow:none!important;border-radius:0!important}.proto,.caption{display:none!important}
body,.phone{font-family:Satoshi,"Tsanger YuYang",-apple-system,sans-serif!important}
.statusbar{background:var(--canvas)}.nav{background:var(--canvas)}.nav::after{content:"";position:absolute;left:0;right:0;top:100%;height:22px;background:linear-gradient(var(--canvas),transparent);pointer-events:none}
.tr{margin-top:12px!important;font-size:16px!important;line-height:1.65!important;color:var(--ink-2)}
.choice .t small{display:block;margin-top:2px;font-size:14px;line-height:1.5;color:var(--ink-2)}
.oa{padding:16px 0;border-bottom:1px solid var(--line)}.oa .h{display:flex;gap:10px;align-items:flex-start}
.oa .mk{width:28px;height:28px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;background:var(--surface-strong,#d9ded9);font-size:13px;font-weight:700;color:var(--ink-2)}
.oa .w{flex:1}.oa .w b{display:block;font-size:16px;line-height:1.35}.oa .w span{display:block;margin-top:3px;font-size:15px;color:var(--ink-2)}
.oa .st{flex:none;font-size:12px;font-weight:700;color:var(--accent-strong)}.oa p{margin:10px 0 0 38px;font-size:16px;line-height:1.65;color:var(--ink-2)}
.cmp .pt{padding:14px 0;border-bottom:1px solid var(--line)}.cmp .pt b{display:block;font-size:14px}.cmp .pt p{margin:6px 0 0}
.cmp .end{margin-top:14px;font-size:16px;font-weight:700;line-height:1.65;color:var(--ink)}` })
  await p.evaluate(({ Q, qi, qx, status, word }) => {
    const L = 'ABCD', hl = s => s.replace(new RegExp(`\\b(${word})\\b`), '<span class="hl">$1</span>')
    state.assist = false
    choices.splice(0, choices.length, ...Q.options.map((o, i) => [o.text.en, i === qi]))
    window.choiceRow = ([text, correct], index) => {
      const show = state.answer !== 'pending', cls = show && correct ? 'correct' : show && index === qx ? 'incorrect' : ''
      const m = cls === 'correct' ? ico('tick') : cls === 'incorrect' ? ico('cross') : ''
      return `<div class="choice ${cls}" data-o="${index}"><span class="m">${L[index]}</span><span class="t">${text}${state.assist ? `<small>${Q.options[index].text.zh}</small>` : ''}</span><span class="s">${m}</span></div>`
    }
    window.questionView = () => `<div class="status"><span>当前词题组 · 4 / 10</span><span class="progress"><i style="width:40%"></i></span></div>
      <div class="passage"><div class="meta"><span class="source">语境练习 · 非官方内容</span><span class="assist ${state.assist ? 'on' : ''}">${ico('translate')}${state.assist ? '隐藏中文' : '中文辅助'}</span></div>
      <p>${hl(Q.context.text.en)}</p>${state.assist ? `<p class="tr">${Q.context.text.zh}</p>` : ''}</div>
      <p class="prompt">${Q.prompt.en}</p>${state.assist ? `<p class="tr" style="margin-top:6px!important">${Q.prompt.zh}</p>` : ''}
      <div class="choices">${choices.map(choiceRow).join('')}</div>`
    const dc = Q.distractorComparison
    window.explanationView = () => `<h2 class="exp-title">深入解析</h2>
      <div class="recap"><div class="eyebrow">本题回顾</div><div class="q">${Q.prompt.en}</div><div class="r">你的选择：${L[qx]} ${Q.options[qx].text.en}</div><div class="a">正确答案：${L[qi]} ${Q.options[qi].text.en}</div></div>
      <div class="section"><h3>语境核心要点</h3><p>${Q.explanationZh}</p></div>
      <div class="section"><h3>逐项解析</h3>${Q.options.map((o, i) => `<div class="oa"><div class="h"><span class="mk">${L[i]}</span><span class="w"><b>${o.text.en}</b><span>${o.text.zh}</span></span><span class="st">${i === qi ? '正确答案' : i === qx ? '最强迷惑项' : '可排除'}</span></div><p>${o.analysisZh}</p></div>`).join('')}</div>
      <div class="section cmp"><h3>最强迷惑项对比</h3><p>${dc.overviewZh}</p>
        <div class="pt"><b>正确答案 · ${L[qi]}</b><p>${dc.correctPointZh}</p></div>
        <div class="pt"><b>迷惑项 · ${L[qx]}</b><p>${dc.distractorPointZh}</p></div>
        <div class="end">${dc.conclusionZh}</div></div>`
    const r0 = window.render
    window.render = () => { r0(); document.querySelector('.statusbar').innerHTML = status }
    render()
  }, { Q: QZ, qi: QI, qx: QX, status: STATUS, word: WORD })
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
  const ph = () => p.$('#phone')
  const meta = {}
  const set = async o => { await p.evaluate(o => { Object.assign(state, o); render() }, o); await p.waitForTimeout(250) }
  const scrollTo = y => p.evaluate(y => { document.querySelector('.scroll').scrollTop = y }, y)
  if (theme === 'light') {
    await shot(await ph(), 'q-plain.jpg'); meta.assist = await relRect(p, '.assist')
    await set({ assist: true }); await shot(await ph(), 'q-assist.jpg')
    // 打开中文后往下滚，让四个选项都露出来
    const max = await p.evaluate(() => { const s = document.querySelector('.scroll'), c = document.querySelector('.choices'); return Math.max(0, Math.min(s.scrollHeight - s.clientHeight, c.offsetTop + c.offsetHeight - s.clientHeight + 110)) })
    fresh('q-scroll'); const N = 30
    for (let i = 0; i <= N; i++) {
      const k = i / N, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
      await scrollTo(Math.round(e * max))
      await (await ph()).screenshot({ path: path.join(OUT, 'q-scroll', String(i).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 92 })
    }
    meta.qScrollFrames = N + 1
    meta.optPick = await relRect(p, `[data-o="${QX}"]`); meta.optRight = await relRect(p, `[data-o="${QI}"]`)
    await set({ answer: 'incorrect' }); await scrollTo(max); await shot(await ph(), 'q-answered.jpg')
    await set({ view: 'explanation' })
    // 解析页滚到最强迷惑项对比
    const emax = await p.evaluate(() => { const s = document.querySelector('.scroll'), c = document.querySelector('.cmp'); return Math.min(s.scrollHeight - s.clientHeight, c.offsetTop - 70) })
    fresh('exp-scroll'); const M = 54
    for (let i = 0; i <= M; i++) {
      const k = i / M, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
      await scrollTo(Math.round(e * emax))
      await (await ph()).screenshot({ path: path.join(OUT, 'exp-scroll', String(i).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 92 })
    }
    meta.expFrames = M + 1
  } else {
    await set({ assist: true, answer: 'incorrect' })
    const max = await p.evaluate(() => { const s = document.querySelector('.scroll'), c = document.querySelector('.choices'); return Math.max(0, Math.min(s.scrollHeight - s.clientHeight, c.offsetTop + c.offsetHeight - s.clientHeight + 110)) })
    await scrollTo(max); await shot(await ph(), 'q-answered-dark.jpg')
  }
  await p.close()
  return meta
}

;(async () => {
  for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { recursive: true, force: true })
  const b = await launch()
  const meta = { size: { w: 390, h: 844 }, word: WORD }
  meta.home = await home(b, 'light'); await home(b, 'dark')
  await today(b, 'light'); await today(b, 'dark')
  meta.q = await question(b, 'light'); await question(b, 'dark')
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1))
  await b.close(); console.log(JSON.stringify(meta))
})()
