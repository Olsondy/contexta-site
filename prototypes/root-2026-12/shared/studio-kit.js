// Edition Loom demo kit: conversation cards and a review sheet built from the sample wordbook.
;(() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const mark = (en, t) => esc(en).replace(new RegExp(`\\b(${t}\\w*)\\b`, 'i'), '<span class="t">$1</span>')
  const WORDS = ['tend', 'vary', 'range', 'settle', 'attract', 'deposit', 'measure', 'establish']
  const word = (w) => CTXA_WORDS.find((x) => x.word === w)

  // deposit carries the full sample from the Contexta page; the others show their card and a context question.
  const DEPOSIT = {
    reading: 'To borrow a telescope from the campus observatory, Amir left a deposit that would be returned when he brought the instrument back undamaged.',
    readingZh: '为了从校园天文台借用望远镜，阿米尔交了一笔押金；在他完好无损地归还仪器后，这笔钱会退还。',
    q: 'What does deposit mean in this context?',
    opts: ['A rental fee kept by the observatory.', 'The full price paid to own the telescope.', 'A payment for repairing an already broken telescope.', 'Money held as security for the borrowed telescope.'],
    right: 3,
    why: '钱会在仪器完好归还后退还，说明它是借用设备时提供的担保。B 是购买，C 文中没有损坏或维修。',
    contrast: 'A 与 D 最像：租金交了就不退，押金满足条件后退还。',
  }
  const draft = (w, { version = 1, status = 'wait', changed = false } = {}) => {
    const d = word(w)
    const s = d.senses[0], ex = s.examples[0]
    const st = { wait: ['wait', '待审核'], ok: ['ok', '已批准'], back: ['bad', '已退回'] }[status]
    const head = `<div class="sheet-head"><span class="w" lang="en">${w}</span><span class="meta"><span class="tagx who"><svg data-mini-av></svg>助手起草</span><span class="tagx">v${version}</span><span class="tagx ${st[0]}">${st[1]}</span></span></div>`
    const card = `<div class="part"><h4>词卡</h4><div><p class="def"><b>${s.pos}</b>${s.zh}</p><p class="en" lang="en">${mark(ex.en, ex.t)}</p><p>${ex.zh}</p></div></div>`
    if (w === 'deposit') {
      const reading = changed
        ? 'To borrow a telescope from the campus observatory, Amir left a deposit <span class="changed">that the observatory would return once the instrument came back undamaged</span>.'
        : mark(DEPOSIT.reading, 'deposit')
      return head + `<div class="sheet-body">${card}` +
        `<div class="part"><h4>阅读</h4><div><p class="en" lang="en">${changed ? reading.replace('deposit', '<span class="t">deposit</span>') : reading}</p><p>${DEPOSIT.readingZh}</p></div></div>` +
        `<div class="part"><h4>语境题</h4><div><p class="en" lang="en">${DEPOSIT.q}</p><ol>${DEPOSIT.opts.map((o, i) => `<li class="${i === DEPOSIT.right ? 'right' : ''}" lang="en"><b>${'ABCD'[i]}</b>${o}</li>`).join('')}</ol></div></div>` +
        `<div class="part"><h4>解析</h4><p>${DEPOSIT.why}</p></div>` +
        `<div class="part"><h4>易混辨析</h4><p>${DEPOSIT.contrast}</p></div></div>`
    }
    const others = d.senses.slice(1, 3).map((x) => x.zh)
    const opts = [s.zh, ...others, word(WORDS[(WORDS.indexOf(w) + 3) % 8]).senses[0].zh].slice(0, 4)
    return head + `<div class="sheet-body">${card}` +
      `<div class="part"><h4>语境题</h4><div><p class="en" lang="en">${mark(d.senses[0].examples[1]?.en || ex.en, ex.t)}</p><p>${w} 在此语境中是什么意思？</p><ol>${opts.map((o, i) => `<li class="${i === 0 ? 'right' : ''}"><b>${'ABCD'[i]}</b>${o}</li>`).join('')}</ol></div></div>` +
      `<div class="part"><h4>解析</h4><p>${d.senses[0].examples[1]?.zh || ex.zh}</p></div></div>`
  }
  const miniAvatars = (root) => root.querySelectorAll('[data-mini-av]').forEach((svg) => { if (!svg.dataset.on) { svg.dataset.on = '1'; CTXA_AVATAR.mount(svg, { state: 'idle' }) } })

  // Conversation steps, following the real flow: request → query → clarification → recommended words → proposal → batch.
  const REQUEST = '给「托福·综合词汇」补 8 个校园生活场景的词。每个词一篇短阅读，再配语境题和解析。'
  const clarify = () => `<div class="kcard" data-clarify><div class="kh"><b>训练形式</b><small data-page>1 / 2</small></div>` +
    `<p class="q" data-q><em>托福 ·</em>每个词出几道语境题？</p><div class="chips" data-opts><button type="button" class="chip">3 道</button><button type="button" class="chip">5 道</button></div>` +
    `<p class="done-note" data-left>还有 2 题未回答</p><button type="button" class="kbtn" data-ok disabled>确认</button></div>`
  const QS = [['每个词出几道语境题？', ['3 道', '5 道']], ['阅读篇幅？', ['短：80–120 词', '中：150–200 词']]]
  const recommend = () => `<div class="kcard" data-rec><div class="kh"><b>推荐选词</b><small>8 个</small></div><div class="chips">${WORDS.map((w) => `<span class="chip en pick" lang="en">${w}</span>`).join('')}</div><button type="button" class="kbtn" data-ok>采用这 8 个词</button></div>`
  const proposal = (a) => `<div class="kcard" data-prop><div class="kh"><b>内容方案</b><small>待确认</small></div><dl class="rows">` +
    [['词本去向', '托福·综合词汇（已有）'], ['主题', '校园生活'], ['词条', `${WORDS.length} 个`], ['每个词', `词卡 · 1 篇${(a[1] || '短').split('：')[0]}阅读 · ${a[0] || '3 道'}语境题 · 逐项解析`]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') +
    `</dl><button type="button" class="kbtn" data-ok>确认方案</button></div>`
  const batch = () => `<div class="kcard batch" data-batch><div class="kh"><b>后台起草</b><small data-n>0 / ${WORDS.length}</small></div><div class="bar"><i></i></div><div class="ws">${WORDS.map((w) => `<span lang="en">${w}</span>`).join('')}</div><p class="done-note" data-note>起草结果都是草稿，送审后进入审核队列。</p></div>`

  /** Plays the conversation inside `chat`; the visitor answers cards, idle steps advance on their own. */
  const playChat = (chat, { onDone, onStep, autoMs = 2000 } = {}) => {
    let timer = 0, alive = true
    const answers = []
    const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(() => alive && fn(), ms) }
    const scroll = () => { chat.scrollTop = chat.scrollHeight }
    const add = (html) => { const el = document.createElement('div'); el.innerHTML = html.trim(); const n = el.firstElementChild; chat.appendChild(n); scroll(); return n }
    const ai = (inner, state = 'idle', who = '') => {
      const n = add(`<div class="msg ai"><svg class="av"></svg><div class="body">${who ? `<p class="who">${who}</p>` : ''}${inner}</div></div>`)
      n.avatar = CTXA_AVATAR.mount(n.querySelector('.av'), { state })
      return n
    }
    const step = {
      start() {
        chat.innerHTML = ''
        answers.length = 0
        onStep?.('start')
        add(`<div class="msg you"><p>${REQUEST}</p></div>`)
        later(step.query, 700)
      },
      query() {
        const n = ai('<p class="tool run"><i></i><b>查询词本</b> 托福·综合词汇</p>', 'acting', '正在查询')
        later(() => { n.querySelector('.tool').classList.remove('run'); n.querySelector('.who').textContent = ''; n.querySelector('.tool').insertAdjacentHTML('beforeend', ' · 用途 托福 · 主题 校园生活'); n.avatar.set('composing'); later(step.clarify, 700) }, 1300)
      },
      clarify() {
        const n = ai('<p>好。确认两件事，我就出方案。</p>' + clarify(), 'input')
        const card = n.querySelector('[data-clarify]')
        const ok = card.querySelector('[data-ok]')
        let qi = 0
        const show = () => {
          card.querySelector('[data-page]').textContent = `${qi + 1} / 2`
          card.querySelector('[data-q]').innerHTML = `<em>托福 ·</em>${QS[qi][0]}`
          card.querySelector('[data-opts]').innerHTML = QS[qi][1].map((o) => `<button type="button" class="chip" aria-pressed="${answers[qi] === o}">${o}</button>`).join('')
          const left = 2 - answers.filter(Boolean).length
          card.querySelector('[data-left]').textContent = left ? `还有 ${left} 题未回答` : '都答好了'
          ok.disabled = left > 0
          // idle: answer for the visitor, then confirm
          later(() => (left ? card.querySelector('.chip')?.click() : ok.click()), autoMs)
        }
        card.addEventListener('click', (e) => {
          const c = e.target.closest('.chip')
          if (c && !ok.dataset.sent) {
            answers[qi] = c.textContent
            if (qi === 0) { qi = 1 }
            show()
            return
          }
          if (e.target.closest('[data-ok]') && !ok.disabled && !ok.dataset.sent) {
            ok.dataset.sent = '1'
            card.querySelectorAll('button').forEach((x) => (x.disabled = true))
            n.avatar.set('idle')
            later(step.recommend, 500)
          }
        })
        show()
      },
      recommend() {
        const n = ai('<p>按校园生活场景，推荐这 8 个词：</p>' + recommend(), 'confirmation')
        const ok = n.querySelector('[data-ok]')
        ok.addEventListener('click', () => { ok.disabled = true; n.avatar.set('idle'); later(step.proposal, 500) })
        later(() => ok.click(), autoMs)
      },
      proposal() {
        const n = ai('<p>方案如下，确认后才会开始生成。</p>' + proposal(answers), 'confirmation')
        const ok = n.querySelector('[data-ok]')
        ok.addEventListener('click', () => { ok.disabled = true; ok.textContent = '已确认'; n.avatar.set('completed'); onStep?.('confirmed', { answers }); audit('确认方案', '校园生活 · 8 个词'); later(step.batch, 600) })
        later(() => ok.click(), autoMs + 600)
      },
      batch() {
        const card = add(batch())
        const spans = [...card.querySelectorAll('.ws span')]
        let k = 0
        const tick = () => {
          if (k >= spans.length) { card.querySelector('[data-note]').textContent = '8 份草稿已送审，等你审核。'; onDone?.(); return }
          spans[k++].classList.add('ok')
          onStep?.('progress', { k, n: spans.length })
          card.querySelector('[data-n]').textContent = `${k} / ${spans.length}`
          card.querySelector('.bar i').style.width = `${(k / spans.length) * 100}%`
          later(tick, 380)
        }
        later(tick, 500)
      },
    }
    return { start: step.start, stop() { alive = false; clearTimeout(timer) }, restart() { alive = true; step.start() } }
  }

  /** Interactive review desk: queue + sheet; approve, or send back with a required reason. */
  const audit = (action, target, note = '') => dispatchEvent(new CustomEvent('studio:audit', { detail: { action, target, note } }))
  const reviewDesk = (root, { onChange, initial = {} } = {}) => {
    const queueEl = root.querySelector('[data-queue]')
    const sheetEl = root.querySelector('[data-sheet]')
    const st = Object.fromEntries(WORDS.map((w) => [w, { status: initial[w] || 'wait', version: 1 }]))
    let cur = 'deposit'
    const label = { wait: '待审核', ok: '已批准', back: '已退回' }
    const renderQueue = () => {
      queueEl.innerHTML = WORDS.map((w) => `<li><button type="button" data-w="${w}" aria-current="${w === cur}"><span lang="en">${w}</span><span class="tagx ${st[w].status === 'ok' ? 'ok' : st[w].status === 'back' ? 'bad' : 'wait'}">${label[st[w].status]}</span></button></li>`).join('')
    }
    const renderSheet = (extra = '') => {
      const s = st[cur]
      const foot = s.status === 'wait'
        ? `<div class="sheet-foot"><button type="button" class="kbtn" data-approve>批准</button><button type="button" class="kbtn bad" data-back>退回草稿</button><span class="grow"></span><span class="done-note">检查通过</span></div>`
        : s.status === 'ok'
          ? `<div class="sheet-foot"><span class="stampx">已批准 v${s.version}</span><span class="grow"></span><span class="done-note">文本已冻结，可加入词本发布</span></div>`
          : `<div class="sheet-foot"><span class="tagx bad">已退回：${esc(s.reason)}</span><span class="grow"></span><button type="button" class="kbtn line" data-regen>带说明重新生成</button></div>`
      sheetEl.innerHTML = `<div class="sheet">${draft(cur, { version: s.version, status: s.status, changed: s.changed })}${extra}${foot}</div>`
      miniAvatars(sheetEl)
    }
    const render = () => { renderQueue(); renderSheet(); onChange?.(st); dispatchEvent(new CustomEvent('studio:review', { detail: st })) }
    const next = () => { const w = WORDS.find((x) => st[x].status === 'wait'); if (w) cur = w }
    root.addEventListener('click', (e) => {
      const q = e.target.closest('[data-w]'); if (q) { cur = q.dataset.w; render(); return }
      if (e.target.closest('[data-approve]')) { st[cur].status = 'ok'; audit('批准', `${cur} v${st[cur].version}`); render(); setTimeout(() => { next(); render() }, 900); return }
      if (e.target.closest('[data-back]')) {
        renderSheet(`<div class="reason"><textarea data-reason maxlength="200" aria-label="退回原因">阅读里押金由谁退还没写清楚，补上主语。</textarea><small>退回原因必填，会写进审计记录。</small><button type="button" class="kbtn bad fill" data-confirm-back>确认退回</button></div>`)
        sheetEl.querySelector('[data-back]')?.remove(); sheetEl.querySelector('[data-approve]')?.remove()
        return
      }
      if (e.target.closest('[data-confirm-back]')) {
        const r = sheetEl.querySelector('[data-reason]').value.trim()
        if (!r) { sheetEl.querySelector('[data-reason]').focus(); return }
        st[cur].status = 'back'; st[cur].reason = r; audit('退回', `${cur} v${st[cur].version}`, r); render(); return
      }
      if (e.target.closest('[data-regen]')) {
        const b = e.target.closest('[data-regen]'); b.disabled = true; b.textContent = '助手重新起草中…'
        audit('带说明重新生成', cur, st[cur].reason)
        setTimeout(() => { st[cur] = { status: 'wait', version: st[cur].version + 1, changed: true }; render() }, 1400)
      }
    })
    render()
    return { state: st }
  }

  window.CTXA_STUDIO = { WORDS, draft, playChat, reviewDesk, miniAvatars, esc, REQUEST, DEPOSIT, word, mark, audit }
})()
