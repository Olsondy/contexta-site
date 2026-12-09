// Edition Loom demo kit, part 2: workspace, assistant queries, entry layers, batch board, release, audit.
;(() => {
  const K = CTXA_STUDIO
  const { esc } = K
  const hhmm = () => new Date().toTimeString().slice(0, 5)

  /** Three-column workspace: plan sessions · conversation · plan and batch panel. */
  const workspace = (root) => {
    root.innerHTML = `<div class="ws-win"><div class="ws-bar"><i></i><i></i><i></i><b>内容助手</b></div><div class="ws-cols">
      <div class="ws-list"><p class="sec">方案会话</p><p class="on"><b>校园生活 · 8 个词</b>刚刚</p><p><b>学术讲座 · 12 个词</b>昨天</p><p><b>图书馆与借阅 · 10 个词</b>3 天前</p></div>
      <div class="ws-chat" data-chat aria-live="polite"></div>
      <div class="ws-side" data-side></div></div></div>`
    const side = root.querySelector('[data-side]')
    const empty = () => { side.innerHTML = '<h5>方案</h5><p class="empty">方案确认后，要求、词条和后台批次会在这里。</p>' }
    empty()
    const player = K.playChat(root.querySelector('[data-chat]'), {
      onStep(kind, d) {
        if (kind === 'start') empty()
        if (kind === 'confirmed') {
          side.innerHTML = `<h5>已确认方案</h5><div class="mini-rows"><div><span>词本</span>托福·综合词汇</div><div><span>主题</span>校园生活</div><div><span>每个词</span>${(d.answers[0] || '3 道')}语境题</div><div><span>阅读</span>${(d.answers[1] || '短').split('：')[0]}篇</div></div>` +
            `<h5>后台批次</h5><div class="batch"><div class="bar"><i data-sbar></i></div><p class="empty" data-stext>排队中…</p></div><p class="empty">批次在后台运行，关掉页面也不影响。失败的词条可以在任务中心重试。</p>`
        }
        if (kind === 'progress') {
          side.querySelector('[data-sbar]').style.width = `${(d.k / d.n) * 100}%`
          side.querySelector('[data-stext]').textContent = d.k < d.n ? `生成中 ${d.k} / ${d.n}` : `${d.n} 份草稿已生成`
        }
      },
    })
    let started = false
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) { started = true; player.start() } }, { threshold: 0.3 }).observe(root)
    return player
  }

  /** The assistant answers questions about wordbooks, content and tasks from real business data. */
  const QUERIES = [
    { q: '托福·综合词汇里，哪些词还没有内容？', tool: '查询词本', a: '这本词本有 40 个词，32 个已有发布内容。还没有内容的 8 个：', words: K.WORDS },
    { q: '这周审核得怎么样了？', tool: '查询内容统计', a: '按审核状态统计：', tiles: [['12', '待审核'], ['86', '已批准'], ['5', '已退回']] },
    { q: '昨天那批生成到哪了？', tool: '查询任务', a: '「学术讲座 · 12 个词」：11 个已生成草稿，1 个失败（模型超时），可以在任务中心重试。', tiles: [['11', '已完成'], ['1', '失败'], ['0', '进行中']] },
  ]
  const queryDemo = (root) => {
    root.innerHTML = `<div class="qa"><div class="ask">${QUERIES.map((x, i) => `<button type="button" class="chip" data-i="${i}">${x.q}</button>`).join('')}</div><div class="chat" data-ans></div></div>`
    const ans = root.querySelector('[data-ans]')
    const show = (i) => {
      const x = QUERIES[i]
      root.querySelectorAll('[data-i]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i)))
      ans.innerHTML = `<div class="msg you"><p>${x.q}</p></div><div class="msg ai"><svg class="av"></svg><div class="body"><p class="tool run"><i></i><b>${x.tool}</b></p></div></div>`
      const av = CTXA_AVATAR.mount(ans.querySelector('.av'), { state: 'acting' })
      setTimeout(() => {
        av.set('completed')
        ans.querySelector('.tool').classList.remove('run')
        ans.querySelector('.body').insertAdjacentHTML('beforeend', `<p>${x.a}</p>` +
          (x.words ? `<div class="chips">${x.words.map((w) => `<span class="chip en" lang="en">${w}</span>`).join('')}</div>` : '') +
          (x.tiles ? `<div class="tiles">${x.tiles.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>` : '') +
          `<p><span class="eg">示例数据</span></p>`)
      }, 900)
    }
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) show(Number(b.dataset.i)) })
    let shown = false
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !shown) { shown = true; show(0) } }, { threshold: 0.4 }).observe(root)
  }

  /** One entry, five layers, using the deposit sample. */
  const LAYERS = [
    ['词卡', '词义、例句和中文译文。', () => { const s = K.word('deposit').senses[0], ex = s.examples[0]; return `<p class="def"><b>${s.pos}</b>${s.zh}</p><p class="en" lang="en">${K.mark(ex.en, ex.t)}</p><p>${ex.zh}</p>` }],
    ['阅读', '把词放回一段短文。', () => `<p class="en" lang="en">${K.mark(K.DEPOSIT.reading, 'deposit')}</p><p>${K.DEPOSIT.readingZh}</p>`],
    ['语境题', '根据上下文判断词义。', () => `<p class="en" lang="en">${K.DEPOSIT.q}</p><ol>${K.DEPOSIT.opts.map((o, i) => `<li class="${i === K.DEPOSIT.right ? 'right' : ''}" lang="en"><b>${'ABCD'[i]}</b>${o}</li>`).join('')}</ol>`],
    ['逐项解析', '每个选项为什么对、为什么错。', () => `<p>${K.DEPOSIT.why}</p>`],
    ['易混辨析', '最像的那个，单独讲清楚。', () => `<p>${K.DEPOSIT.contrast}</p>`],
  ]
  const entryTabs = (root) => {
    root.innerHTML = `<div class="tabs-x" role="tablist">${LAYERS.map(([n], i) => `<button type="button" role="tab" data-i="${i}" aria-selected="${i === 0}">${n}</button>`).join('')}</div><div class="tab-pane" role="tabpanel" data-pane></div>`
    const pane = root.querySelector('[data-pane]')
    const show = (i) => {
      root.querySelectorAll('[role="tab"]').forEach((b) => b.setAttribute('aria-selected', String(Number(b.dataset.i) === i)))
      const [n, d, f] = LAYERS[i]
      pane.innerHTML = `<div class="part"><h4>${n} · ${d}</h4><div>${f()}</div></div><p class="who-line"><span class="tagx who"><svg data-mini-av></svg>助手起草</span><span class="tagx wait">待你审核</span></p>`
      K.miniAvatars(pane)
    }
    root.addEventListener('click', (e) => { const b = e.target.closest('[role="tab"]'); if (b) show(Number(b.dataset.i)) })
    show(0)
  }

  /** Background batch: per-word runs, a failure to retry, and regenerate-with-note on a finished draft. */
  const batchBoard = (root) => {
    const grade = { tend: 'A', vary: 'B', range: 'A', settle: 'A', attract: 'A', deposit: 'A', measure: 'B', establish: 'A' }
    const st = Object.fromEntries(K.WORDS.map((w) => [w, { s: 'queue', v: 0 }]))
    let sel = null
    root.innerHTML = `<div class="board" data-board></div><div class="board-tools" data-tools></div>`
    const board = root.querySelector('[data-board]'), tools = root.querySelector('[data-tools]')
    const tag = (x) => ({ queue: '<span class="tagx">排队</span>', run: '<span class="tagx wait">生成中</span>', fail: '<span class="tagx bad">失败</span>', draft: `<span class="tagx ok">草稿 v${x.v}</span>` })[x.s]
    const render = () => {
      board.innerHTML = K.WORDS.map((w) => `<button type="button" class="tile ${st[w].s === 'run' ? 'run' : ''}" data-w="${w}" aria-pressed="${sel === w}"><span class="w" lang="en">${w}</span><span class="s">${tag(st[w])}${st[w].s === 'draft' ? `<span class="tagx">质量 ${grade[w]}</span>` : ''}</span><span class="bar2"><i style="${st[w].s === 'draft' ? 'width:100%' : ''}"></i></span></button>`).join('')
      const x = sel && st[sel]
      tools.innerHTML = !x ? '<p>点一个词条看看能做什么。每个词单独执行；一个失败，不影响其他词。</p>'
        : x.s === 'fail' ? `<p><b lang="en">${sel}</b> 生成失败：模型超时。重试会用同样的方案再跑一次，之前的执行记录都保留。</p><div class="row"><button type="button" class="kbtn" data-retry>重试</button></div>`
        : x.s === 'draft' ? `<p><b lang="en">${sel}</b> 已生成草稿 v${x.v}。不满意的话，写一段说明让助手重写；结果是新版本，旧的不会被覆盖。</p><textarea data-note maxlength="500" aria-label="补充说明">阅读换成图书馆借书的场景，句子再短一些。</textarea><div class="row"><button type="button" class="kbtn line" data-regen>带说明重新生成</button><span class="eg">说明不能改变方案要求</span></div>`
        : `<p><b lang="en">${sel}</b> ${x.s === 'run' ? '正在生成…' : '排队中，马上轮到它。'}</p>`
    }
    const run = (w, then) => { st[w].s = 'run'; render(); setTimeout(() => { then(); render() }, 1250) }
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-w]'); if (t) { sel = t.dataset.w; render(); return }
      if (e.target.closest('[data-retry]')) { K.audit('重试', sel); const w = sel; run(w, () => { st[w] = { s: 'draft', v: 1 } }) }
      if (e.target.closest('[data-regen]')) { const note = root.querySelector('[data-note]').value.trim(); if (!note) return; const w = sel; K.audit('带说明重新生成', w, note); run(w, () => { st[w] = { s: 'draft', v: st[w].v + 1 } }) }
    })
    render()
    let started = false
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started) return
      started = true
      K.WORDS.forEach((w, i) => setTimeout(() => run(w, () => { st[w] = w === 'measure' ? { s: 'fail', v: 0 } : { s: 'draft', v: 1 } }), 300 + i * 420))
      setTimeout(() => { if (!sel) { sel = 'measure'; render() } }, 300 + 8 * 420 + 1400)
    }, { threshold: 0.4 }).observe(root)
  }

  /** Release: pick approved members, activate a new edition, re-enable an older one. */
  const releaseComposer = (root, { initial = {} } = {}) => {
    let review = Object.fromEntries(K.WORDS.map((w) => [w, { status: initial[w] || 'wait' }]))
    const eds = [{ n: 1, count: 24 }, { n: 2, count: 32 }]
    let live = 2
    const picked = new Set(), published = new Set()
    root.innerHTML = `<div class="composer"><div><ul class="members" data-members></ul><div class="row" style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button type="button" class="kbtn" data-activate>发布为新版本</button><span class="done-note" data-hint></span></div></div><div><ul class="rel" data-rel></ul><p class="done-note" data-rel-note style="margin-top:10px"></p></div></div>`
    const mEl = root.querySelector('[data-members]'), rEl = root.querySelector('[data-rel]')
    const lab = { wait: ['wait', '待审核'], ok: ['ok', '已批准'], back: ['bad', '已退回'] }
    const render = () => {
      for (const w of K.WORDS) if (review[w].status !== 'ok' || published.has(w)) picked.delete(w)
      mEl.innerHTML = K.WORDS.map((w) => {
        const pub = published.has(w), ok = review[w].status === 'ok' && !pub
        const [cls, text] = pub ? ['ok', '已发布'] : lab[review[w].status]
        return `<li class="${ok ? '' : 'dis'}"><input type="checkbox" data-m="${w}" ${ok ? '' : 'disabled'} ${picked.has(w) ? 'checked' : ''} aria-label="加入 ${w}"><span lang="en">${w}</span><span class="tagx ${cls}">${text}</span></li>`
      }).join('')
      const top = eds.at(-1)
      root.querySelector('[data-hint]').textContent = picked.size ? `第 ${top.n + 1} 版 = 第 ${top.n} 版的 ${top.count} 个词 + 新加 ${picked.size} 个` : '只有已批准的词条能勾选。'
      root.querySelector('[data-activate]').disabled = picked.size === 0
      rEl.innerHTML = eds.slice().reverse().map((e) => `<li class="${e.n === live ? 'live' : ''}"><b>第 ${e.n} 版</b><span>${e.count} 个词${e.n === live ? ' · 生效中' : ''}</span>${e.n === live ? '<span class="tagx ok">练习端读取</span>' : `<button type="button" data-use="${e.n}">重新启用</button>`}</li>`).join('')
    }
    addEventListener('studio:review', (e) => { review = Object.fromEntries(K.WORDS.map((w) => [w, { status: e.detail[w].status }])); render() })
    root.addEventListener('change', (e) => { const c = e.target.closest('[data-m]'); if (!c) return; c.checked ? picked.add(c.dataset.m) : picked.delete(c.dataset.m); render() })
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-activate]') && picked.size) {
        const top = eds.at(-1); eds.push({ n: top.n + 1, count: top.count + picked.size }); live = top.n + 1
        K.audit('发布', `托福·综合词汇 第 ${live} 版`, `新增 ${[...picked].join('、')}`)
        for (const w of picked) published.add(w)
        picked.clear()
        root.querySelector('[data-rel-note]').textContent = '已发布的版本不再改动。要修正内容，就审核新版本，再发一版。'
        render()
        return
      }
      const u = e.target.closest('[data-use]')
      if (u) {
        const prev = live; live = Number(u.dataset.use)
        K.audit('回滚', `托福·综合词汇 第 ${live} 版`, `从第 ${prev} 版切回`)
        root.querySelector('[data-rel-note]').textContent = `练习端改读第 ${live} 版。已经开始的练习，继续用第 ${prev} 版练完。`
        render()
      }
    })
    render()
  }

  /** Audit trail: seeded entries plus whatever the visitor does on this page. */
  const auditLog = (root) => {
    const seed = [
      ['09:12', '你', '确认方案', '校园生活 · 8 个词'],
      ['09:13', '系统', '创建批次', '8 个词条排队生成'],
      ['10:02', '你', '批准', 'tend v1、range v1、settle v1、attract v1'],
      ['10:05', '你', '退回', 'vary v1 · 例句和词义不一致'],
    ]
    root.innerHTML = `<ol class="audit" data-list>${seed.reverse().map(([t, who, a, x]) => `<li><time>今天 ${t}</time><span>${who}</span><span><b>${a}</b> ${x}</span></li>`).join('')}</ol>`
    const list = root.querySelector('[data-list]')
    addEventListener('studio:audit', (e) => {
      const { action, target, note } = e.detail
      list.insertAdjacentHTML('afterbegin', `<li class="new"><time>今天 ${hhmm()}</time><span>你</span><span><b>${esc(action)}</b> ${esc(target)}${note ? ` · ${esc(note)}` : ''}</span></li>`)
    })
  }

  Object.assign(CTXA_STUDIO, { workspace, queryDemo, entryTabs, batchBoard, releaseComposer, auditLog, LAYERS, QUERIES })
})()
