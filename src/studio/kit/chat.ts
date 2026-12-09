// The hero workspace: plan sessions, the assistant conversation, and the plan/batch side panel.
import type { AssistantAvatarState } from '../avatar/mount'
import { $, at, audit, hit, NAMES, REQUEST, Scope } from './core'

const QS: [string, string[]][] = [
  ['每个词出几道语境题？', ['3 道', '5 道']],
  ['阅读篇幅？', ['短：80–120 词', '中：150–200 词']],
]

type Step = 'start' | 'confirmed' | 'progress'
type StepDetail = { answers: string[]; k: number; n: number }

/**
 * Plays the real flow: request → query → clarification → recommended words → proposal → batch.
 * The visitor can answer the cards; idle steps advance on their own.
 */
function playChat(
  scope: Scope,
  chat: HTMLElement,
  onStep: (kind: Step, detail: StepDetail) => void,
  autoMs = 2000,
) {
  let timer = 0
  const answers: string[] = []
  const detail = (k = 0) => ({ answers, k, n: NAMES.length })
  const later = (fn: () => void, ms: number) => {
    clearTimeout(timer)
    timer = scope.later(fn, ms)
  }
  const add = (html: string) => {
    const holder = document.createElement('div')
    holder.innerHTML = html.trim()
    const node = holder.firstElementChild as HTMLElement
    chat.appendChild(node)
    chat.scrollTop = chat.scrollHeight
    return node
  }
  const ai = (inner: string, state: AssistantAvatarState = 'idle', who = '') => {
    const node = add(
      `<div class="msg ai"><svg class="av"></svg><div class="body">${who ? `<p class="who">${who}</p>` : ''}${inner}</div></div>`,
    )
    return { node, avatar: scope.avatar($<SVGSVGElement>(node, '.av'), state) }
  }

  const start = () => {
    chat.innerHTML = ''
    answers.length = 0
    onStep('start', detail())
    add(`<div class="msg you"><p>${REQUEST}</p></div>`)
    later(query, 700)
  }

  const query = () => {
    const { node, avatar } = ai(
      '<p class="tool run"><i></i><b>查询词本</b> 托福·综合词汇</p>',
      'acting',
      '正在查询',
    )
    later(() => {
      const tool = $(node, '.tool')
      tool.classList.remove('run')
      $(node, '.who').textContent = ''
      tool.insertAdjacentHTML('beforeend', ' · 用途 托福 · 主题 校园生活')
      avatar.set('composing')
      later(clarify, 700)
    }, 1300)
  }

  const clarify = () => {
    const { node, avatar } = ai(
      `<p>好。确认两件事，我就出方案。</p><div class="kcard" data-clarify><div class="kh"><b>训练形式</b><small data-page>1 / 2</small></div><p class="q" data-q></p><div class="chips" data-opts></div><p class="done-note" data-left></p><button type="button" class="kbtn" data-ok disabled>确认</button></div>`,
      'input',
    )
    const card = $(node, '[data-clarify]')
    const ok = $<HTMLButtonElement>(card, '[data-ok]')
    let qi = 0
    let sent = false
    const show = () => {
      const [q, opts] = at(QS, qi)
      $(card, '[data-page]').textContent = `${qi + 1} / ${QS.length}`
      $(card, '[data-q]').innerHTML = `<em>托福 ·</em>${q}`
      $(card, '[data-opts]').innerHTML = opts
        .map(
          (o) =>
            `<button type="button" class="chip" aria-pressed="${answers[qi] === o}">${o}</button>`,
        )
        .join('')
      const left = QS.length - answers.filter(Boolean).length
      $(card, '[data-left]').textContent = left ? `还有 ${left} 题未回答` : '都答好了'
      ok.disabled = left > 0
      later(() => (left ? card.querySelector<HTMLElement>('.chip')?.click() : ok.click()), autoMs)
    }
    scope.on(card, 'click', (event) => {
      if (sent) return
      const chip = hit(event, '.chip')
      if (chip) {
        answers[qi] = chip.textContent ?? ''
        const next = QS.findIndex((_, i) => !answers[i])
        if (next >= 0) qi = next
        show()
        return
      }
      if (hit(event, '[data-ok]') && !ok.disabled) {
        sent = true
        for (const b of card.querySelectorAll('button')) b.disabled = true
        avatar.set('idle')
        later(recommend, 500)
      }
    })
    show()
  }

  const recommend = () => {
    const { node, avatar } = ai(
      `<p>按校园生活场景，推荐这 8 个词：</p><div class="kcard"><div class="kh"><b>推荐选词</b><small>8 个</small></div><div class="chips">${NAMES.map((w) => `<span class="chip en pick" lang="en">${w}</span>`).join('')}</div><button type="button" class="kbtn" data-ok>采用这 8 个词</button></div>`,
      'confirmation',
    )
    const ok = $<HTMLButtonElement>(node, '[data-ok]')
    scope.on(ok, 'click', () => {
      if (ok.disabled) return
      ok.disabled = true
      avatar.set('idle')
      later(proposal, 500)
    })
    later(() => ok.click(), autoMs)
  }

  const proposal = () => {
    const rows: [string, string][] = [
      ['词本去向', '托福·综合词汇（已有）'],
      ['主题', '校园生活'],
      ['词条', `${NAMES.length} 个`],
      [
        '每个词',
        `词卡 · 1 篇${(answers[1] || '短').split('：')[0]}阅读 · ${answers[0] || '3 道'}语境题 · 逐项解析`,
      ],
    ]
    const { node, avatar } = ai(
      `<p>方案如下，确认后才会开始生成。</p><div class="kcard"><div class="kh"><b>内容方案</b><small>待确认</small></div><dl class="rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><button type="button" class="kbtn" data-ok>确认方案</button></div>`,
      'confirmation',
    )
    const ok = $<HTMLButtonElement>(node, '[data-ok]')
    scope.on(ok, 'click', () => {
      if (ok.disabled) return
      ok.disabled = true
      ok.textContent = '已确认'
      avatar.set('completed')
      onStep('confirmed', detail())
      audit('确认方案', '校园生活 · 8 个词')
      later(batch, 600)
    })
    later(() => ok.click(), autoMs + 600)
  }

  const batch = () => {
    const card = add(
      `<div class="kcard batch"><div class="kh"><b>后台起草</b><small data-n>0 / ${NAMES.length}</small></div><div class="bar"><i></i></div><div class="ws">${NAMES.map((w) => `<span lang="en">${w}</span>`).join('')}</div><p class="done-note" data-note>起草结果都是草稿，送审后进入审核队列。</p></div>`,
    )
    const spans = [...card.querySelectorAll('.ws span')]
    let k = 0
    const tick = () => {
      const span = spans[k]
      if (!span) {
        $(card, '[data-note]').textContent = '8 份草稿已送审，等你审核。'
        return
      }
      span.classList.add('ok')
      k += 1
      onStep('progress', detail(k))
      $(card, '[data-n]').textContent = `${k} / ${spans.length}`
      $(card, '.bar i').style.width = `${(k / spans.length) * 100}%`
      later(tick, 380)
    }
    later(tick, 500)
  }

  return start
}

export function mountWorkspace(root: HTMLElement) {
  const scope = new Scope()
  root.innerHTML = `<div class="ws-win"><div class="ws-bar"><i></i><i></i><i></i><b>内容助手</b></div><div class="ws-cols">
    <div class="ws-list"><p class="sec">方案会话</p><p class="on"><b>校园生活 · 8 个词</b>刚刚</p><p><b>学术讲座 · 12 个词</b>昨天</p><p><b>图书馆与借阅 · 10 个词</b>3 天前</p></div>
    <div class="ws-chat" data-chat aria-live="polite"></div>
    <div class="ws-side" data-side></div></div></div>`
  const side = $(root, '[data-side]')
  const empty = () => {
    side.innerHTML = '<h5>方案</h5><p class="empty">方案确认后，要求、词条和后台批次会在这里。</p>'
  }
  empty()
  const start = playChat(scope, $(root, '[data-chat]'), (kind, { answers, k, n }) => {
    if (kind === 'start') empty()
    if (kind === 'confirmed') {
      side.innerHTML = `<h5>已确认方案</h5><div class="mini-rows"><div><span>词本</span>托福·综合词汇</div><div><span>主题</span>校园生活</div><div><span>每个词</span>${answers[0] || '3 道'}语境题</div><div><span>阅读</span>${(answers[1] || '短').split('：')[0]}篇</div></div><h5>后台批次</h5><div class="batch"><div class="bar"><i data-sbar></i></div><p class="empty" data-stext>排队中…</p></div><p class="empty">批次在后台运行，关掉页面也不影响。失败的词条可以在任务中心重试。</p>`
    }
    if (kind === 'progress') {
      $(side, '[data-sbar]').style.width = `${(k / n) * 100}%`
      $(side, '[data-stext]').textContent = k < n ? `生成中 ${k} / ${n}` : `${n} 份草稿已生成`
    }
  })
  scope.firstSeen(root, 0.3, start)
  return () => {
    scope.dispose()
    root.innerHTML = ''
  }
}
