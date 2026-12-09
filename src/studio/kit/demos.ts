// Feature demos //01–//05: clarification, proposal, assistant queries, entry layers, background batch.
import type { Avatar } from '../avatar/mount'
import {
  $,
  at,
  audit,
  DEPOSIT,
  esc,
  hit,
  mark,
  miniAvatars,
  NAMES,
  options,
  Scope,
  wordCard,
} from './core'

type Cleanup = () => void
const done = (scope: Scope, root: HTMLElement): Cleanup => {
  return () => {
    scope.dispose()
    root.innerHTML = ''
  }
}

/** //01 Five clarification groups in order; the current group is a paged card. */
export function mountClarify(root: HTMLElement): Cleanup {
  const scope = new Scope()
  const QS: [string, string[]][] = [
    ['每个词出几道语境题？', ['3 道', '5 道']],
    ['阅读篇幅？', ['短：80–120 词', '中：150–200 词']],
    ['解析写到什么程度？', ['每个选项都解释', '只解释正确项']],
  ]
  const answers: string[] = []
  let qi = 0
  const draw = () => {
    const [q, opts] = at(QS, qi)
    const left = QS.length - answers.filter(Boolean).length
    root.innerHTML = `<div class="groups"><span class="done">学习用途</span><span class="done">用途要求</span><span class="done">词本去向</span><span class="done">生成目标</span><span class="now">训练形式</span></div><div class="kcard"><div class="kh"><b>训练形式</b><span class="pager"><button type="button" data-p="-1">上一个</button>${qi + 1} / ${QS.length}<button type="button" data-p="1">下一个</button></span></div><p class="q"><em>托福 ·</em>${q}</p><div class="chips">${opts.map((o) => `<button type="button" class="chip" aria-pressed="${answers[qi] === o}">${o}</button>`).join('')}</div><input class="custom" placeholder="或者自己填写" aria-label="自己填写"><p class="done-note">${left ? `还有 ${left} 题未回答` : '都答好了，可以提交'}</p><button type="button" class="kbtn" ${left ? 'disabled' : ''} data-submit>提交这一组</button></div>`
  }
  scope.on(root, 'click', (event) => {
    const pager = hit(event, '[data-p]')
    if (pager) {
      qi = Math.min(QS.length - 1, Math.max(0, qi + Number(pager.dataset.p)))
      draw()
      return
    }
    const chip = hit(event, '.chip')
    if (chip) {
      answers[qi] = chip.textContent ?? ''
      const next = QS.findIndex((_, i) => !answers[i])
      if (next >= 0) qi = next
      draw()
      return
    }
    if (hit(event, '[data-submit]')) {
      $(root, '.kcard').innerHTML =
        `<div class="kh"><b>训练形式</b><small>已提交</small></div><p class="done-note">${answers.map(esc).join(' · ')}</p><p class="done-note">要求齐了，助手接着整理方案。</p>`
    }
  })
  draw()
  return done(scope, root)
}

/** //02 The proposal card; confirming creates the batch. */
export function mountProposal(root: HTMLElement): Cleanup {
  const scope = new Scope()
  const fresh = new Set(['establish', 'measure'])
  const draw = (confirmed: boolean) => {
    const words = NAMES.map(
      (w) => w + (fresh.has(w) ? '<span class="newtag">新登记</span>' : ''),
    ).join(' · ')
    root.innerHTML = `<div class="kcard"><div class="kh"><b>内容方案 · 托福</b><small>${confirmed ? '已确认' : '待确认'}</small></div><dl class="rows"><div><dt>词本去向</dt><dd>托福·综合词汇（已有词本）</dd></div><div><dt>主题</dt><dd>校园生活（复用已有主题）</dd></div><div><dt>内容场景</dt><dd>宿舍、图书馆、课堂讨论、社团活动</dd></div><div><dt>词条</dt><dd lang="en">${words}</dd></div><div><dt>可复用</dt><dd>无，全部生成</dd></div><div><dt>每个词</dt><dd>词卡 · 1 篇短阅读 · 3 道语境题 · 逐项解析 · 易混辨析</dd></div></dl>${
      confirmed
        ? '<div class="kcard batch proposal-batch"><div class="kh"><b>已创建批次</b><small>8 个词条排队</small></div><p class="done-note">新登记 2 个词，收录 8 个词进《托福·综合词汇》。</p></div>'
        : '<button type="button" class="kbtn" data-ok>确认方案</button>'
    }</div>`
  }
  scope.on(root, 'click', (event) => {
    if (!hit(event, '[data-ok]')) return
    draw(true)
    audit('确认方案', '校园生活 · 8 个词')
  })
  draw(false)
  return done(scope, root)
}

/** //03 The assistant answers from wordbook, content and task data. */
const QUERIES: {
  q: string
  tool: string
  a: string
  words?: string[]
  tiles?: [string, string][]
}[] = [
  {
    q: '托福·综合词汇里，哪些词还没有内容？',
    tool: '查询词本',
    a: '这本词本有 40 个词，32 个已有发布内容。还没有内容的 8 个：',
    words: NAMES,
  },
  {
    q: '这周审核得怎么样了？',
    tool: '查询内容统计',
    a: '按审核状态统计：',
    tiles: [
      ['12', '待审核'],
      ['86', '已批准'],
      ['5', '已退回'],
    ],
  },
  {
    q: '昨天那批生成到哪了？',
    tool: '查询任务',
    a: '「学术讲座 · 12 个词」：11 个已生成草稿，1 个失败（模型超时），可以在任务中心重试。',
    tiles: [
      ['11', '已完成'],
      ['1', '失败'],
      ['0', '进行中'],
    ],
  },
]

export function mountQuery(root: HTMLElement): Cleanup {
  const scope = new Scope()
  root.innerHTML = `<div class="qa"><div class="ask">${QUERIES.map((x, i) => `<button type="button" class="chip" data-i="${i}">${x.q}</button>`).join('')}</div><div class="chat" data-ans></div></div>`
  const ans = $(root, '[data-ans]')
  let avatar: Avatar | undefined
  let timer = 0
  const show = (i: number) => {
    const x = at(QUERIES, i)
    for (const b of root.querySelectorAll<HTMLElement>('[data-i]'))
      b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i))
    clearTimeout(timer)
    avatar?.dispose()
    ans.innerHTML = `<div class="msg you"><p>${x.q}</p></div><div class="msg ai"><svg class="av"></svg><div class="body"><p class="tool run"><i></i><b>${x.tool}</b></p></div></div>`
    const current = scope.avatar($<SVGSVGElement>(ans, '.av'), 'acting')
    avatar = current
    timer = scope.later(() => {
      current.set('completed')
      $(ans, '.tool').classList.remove('run')
      $(ans, '.body').insertAdjacentHTML(
        'beforeend',
        `<p>${x.a}</p>${x.words ? `<div class="chips">${x.words.map((w) => `<span class="chip en" lang="en">${w}</span>`).join('')}</div>` : ''}${x.tiles ? `<div class="tiles">${x.tiles.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>` : ''}<p><span class="eg">示例数据</span></p>`,
      )
    }, 900)
  }
  scope.on(root, 'click', (event) => {
    const b = hit(event, '[data-i]')
    if (b) show(Number(b.dataset.i))
  })
  scope.firstSeen(root, 0.4, () => show(0))
  return done(scope, root)
}

/** //04 One entry, five layers, using the deposit sample. */
const LAYERS: [name: string, note: string, body: () => string][] = [
  ['词卡', '词义、例句和中文译文。', () => wordCard('deposit')],
  [
    '阅读',
    '把词放回一段短文。',
    () =>
      `<p class="en" lang="en">${mark(DEPOSIT.reading, 'deposit')}</p><p>${DEPOSIT.readingZh}</p>`,
  ],
  [
    '语境题',
    '根据上下文判断词义。',
    () => `<p class="en" lang="en">${DEPOSIT.q}</p>${options(DEPOSIT.opts, DEPOSIT.right)}`,
  ],
  ['逐项解析', '每个选项为什么对、为什么错。', () => `<p>${DEPOSIT.why}</p>`],
  ['易混辨析', '最像的那个，单独讲清楚。', () => `<p>${DEPOSIT.contrast}</p>`],
]

export function mountEntry(root: HTMLElement): Cleanup {
  const scope = new Scope()
  root.innerHTML = `<div class="tabs-x" role="tablist" aria-label="词条内容">${LAYERS.map(([n], i) => `<button type="button" role="tab" data-i="${i}" aria-selected="${i === 0}">${n}</button>`).join('')}</div><div class="tab-pane" role="tabpanel" data-pane></div>`
  const pane = $(root, '[data-pane]')
  let avatars: Avatar[] = []
  const show = (i: number) => {
    for (const b of root.querySelectorAll<HTMLElement>('[role="tab"]'))
      b.setAttribute('aria-selected', String(Number(b.dataset.i) === i))
    const [name, note, body] = at(LAYERS, i)
    for (const a of avatars) a.dispose()
    pane.innerHTML = `<div class="part"><h4>${name} · ${note}</h4><div>${body()}</div></div><p class="who-line"><span class="tagx who"><svg data-mini-av></svg>助手起草</span><span class="tagx wait">待你审核</span></p>`
    avatars = miniAvatars(pane)
  }
  scope.on(root, 'click', (event) => {
    const b = hit(event, '[role="tab"]')
    if (b) show(Number(b.dataset.i))
  })
  scope.add(() => {
    for (const a of avatars) a.dispose()
  })
  show(0)
  return done(scope, root)
}

/** //05 Per-word runs, one failure to retry, and regenerate-with-note on a finished draft. */
type Run = { s: 'queue' | 'run' | 'fail' | 'draft'; v: number }

export function mountBatch(root: HTMLElement): Cleanup {
  const scope = new Scope()
  const grade: Record<string, string> = { vary: 'B', measure: 'B' }
  const st: Record<string, Run> = Object.fromEntries(NAMES.map((w) => [w, { s: 'queue', v: 0 }]))
  const get = (w: string): Run => st[w] ?? { s: 'queue', v: 0 }
  let sel: string | null = null
  root.innerHTML = '<div class="board" data-board></div><div class="board-tools" data-tools></div>'
  const board = $(root, '[data-board]')
  const tools = $(root, '[data-tools]')
  const tag = (x: Run) =>
    ({
      queue: '<span class="tagx">排队</span>',
      run: '<span class="tagx wait">生成中</span>',
      fail: '<span class="tagx bad">失败</span>',
      draft: `<span class="tagx ok">草稿 v${x.v}</span>`,
    })[x.s]
  const render = () => {
    board.innerHTML = NAMES.map((w) => {
      const x = get(w)
      return `<button type="button" class="tile ${x.s === 'run' ? 'run' : ''}" data-w="${w}" aria-pressed="${sel === w}"><span class="w" lang="en">${w}</span><span class="s">${tag(x)}${x.s === 'draft' ? `<span class="tagx">质量 ${grade[w] ?? 'A'}</span>` : ''}</span><span class="bar2"><i style="${x.s === 'draft' ? 'width:100%' : ''}"></i></span></button>`
    }).join('')
    const x = sel ? get(sel) : null
    tools.innerHTML = !x
      ? '<p>点一个词条看看能做什么。每个词单独执行；一个失败，不影响其他词。</p>'
      : x.s === 'fail'
        ? `<p><b lang="en">${sel}</b> 生成失败：模型超时。重试会用同样的方案再跑一次，之前的执行记录都保留。</p><div class="row"><button type="button" class="kbtn" data-retry>重试</button></div>`
        : x.s === 'draft'
          ? `<p><b lang="en">${sel}</b> 已生成草稿 v${x.v}。不满意的话，写一段说明让助手重写；结果是新版本，旧的不会被覆盖。</p><textarea data-note maxlength="500" aria-label="补充说明">阅读换成图书馆借书的场景，句子再短一些。</textarea><div class="row"><button type="button" class="kbtn line" data-regen>带说明重新生成</button><span class="eg">说明不能改变方案要求</span></div>`
          : `<p><b lang="en">${sel}</b> ${x.s === 'run' ? '正在生成…' : '排队中，马上轮到它。'}</p>`
  }
  const run = (w: string, then: () => Run) => {
    st[w] = { ...get(w), s: 'run' }
    render()
    scope.later(() => {
      st[w] = then()
      render()
    }, 1250)
  }
  scope.on(root, 'click', (event) => {
    const tile = hit(event, '[data-w]')
    if (tile) {
      sel = tile.dataset.w ?? null
      render()
      return
    }
    const w = sel
    if (!w) return
    if (hit(event, '[data-retry]')) {
      audit('重试', w)
      run(w, () => ({ s: 'draft', v: 1 }))
    }
    if (hit(event, '[data-regen]')) {
      const note = $<HTMLTextAreaElement>(root, '[data-note]').value.trim()
      if (!note) return
      audit('带说明重新生成', w, note)
      const v = get(w).v
      run(w, () => ({ s: 'draft', v: v + 1 }))
    }
  })
  render()
  scope.firstSeen(root, 0.4, () => {
    NAMES.forEach((w, i) => {
      scope.later(
        () => run(w, () => (w === 'measure' ? { s: 'fail', v: 0 } : { s: 'draft', v: 1 })),
        300 + i * 420,
      )
    })
    scope.later(
      () => {
        if (sel) return
        sel = 'measure'
        render()
      },
      300 + NAMES.length * 420 + 1400,
    )
  })
  return done(scope, root)
}
