// Feature demos //06–//08: the review desk, the release composer, and the audit trail.
import type { Avatar } from '../avatar/mount'
import {
  $,
  type AuditEntry,
  audit,
  draft,
  esc,
  hit,
  miniAvatars,
  NAMES,
  type ReviewStatus,
  Scope,
  STATUS,
} from './core'

type Cleanup = () => void
type Review = { status: ReviewStatus; version: number; reason?: string; changed?: boolean }
type ReviewState = Record<string, Review>

/** Words already approved before the visitor arrives. */
export const INITIAL: Record<string, ReviewStatus> = {
  tend: 'ok',
  range: 'ok',
  settle: 'ok',
  attract: 'ok',
}

const REVIEW_EVENT = 'studio:review'

/** //06 Queue + sheet: approve, or send back with a required reason, then regenerate with a note. */
export function mountReviewDesk(root: HTMLElement): Cleanup {
  const scope = new Scope()
  root.innerHTML =
    '<div class="desk2"><ul class="queue" data-queue aria-label="审核队列"></ul><div data-sheet></div></div>'
  const queueEl = $(root, '[data-queue]')
  const sheetEl = $(root, '[data-sheet]')
  const st: ReviewState = Object.fromEntries(
    NAMES.map((w) => [w, { status: INITIAL[w] ?? 'wait', version: 1 }]),
  )
  const get = (w: string): Review => st[w] ?? { status: 'wait', version: 1 }
  let cur = 'deposit'
  let avatars: Avatar[] = []
  scope.add(() => {
    for (const a of avatars) a.dispose()
  })

  const renderQueue = () => {
    queueEl.innerHTML = NAMES.map((w) => {
      const [cls, label] = STATUS[get(w).status]
      return `<li><button type="button" data-w="${w}" aria-current="${w === cur}"><span lang="en">${w}</span><span class="tagx ${cls}">${label}</span></button></li>`
    }).join('')
  }
  const renderSheet = (extra = '') => {
    const s = get(cur)
    const foot =
      s.status === 'wait'
        ? '<div class="sheet-foot"><button type="button" class="kbtn" data-approve>批准</button><button type="button" class="kbtn bad" data-back>退回草稿</button><span class="grow"></span><span class="done-note">检查通过</span></div>'
        : s.status === 'ok'
          ? `<div class="sheet-foot"><span class="stampx">已批准 v${s.version}</span><span class="grow"></span><span class="done-note">文本已冻结，可加入词本发布</span></div>`
          : `<div class="sheet-foot"><span class="tagx bad">已退回：${esc(s.reason ?? '')}</span><span class="grow"></span><button type="button" class="kbtn line" data-regen>带说明重新生成</button></div>`
    for (const a of avatars) a.dispose()
    sheetEl.innerHTML = `<div class="sheet">${draft(cur, s)}${extra}${foot}</div>`
    avatars = miniAvatars(sheetEl)
  }
  const render = () => {
    renderQueue()
    renderSheet()
    dispatchEvent(new CustomEvent<ReviewState>(REVIEW_EVENT, { detail: st }))
  }
  const next = () => {
    const w = NAMES.find((x) => get(x).status === 'wait')
    if (w) cur = w
  }

  scope.on(root, 'click', (event) => {
    const q = hit(event, '[data-w]')
    if (q) {
      cur = q.dataset.w ?? cur
      render()
      return
    }
    const s = get(cur)
    if (hit(event, '[data-approve]')) {
      st[cur] = { ...s, status: 'ok' }
      audit('批准', `${cur} v${s.version}`)
      render()
      scope.later(() => {
        next()
        render()
      }, 900)
      return
    }
    if (hit(event, '[data-back]')) {
      renderSheet(
        '<div class="reason"><textarea data-reason maxlength="200" aria-label="退回原因">阅读里押金由谁退还没写清楚，补上主语。</textarea><small>退回原因必填，会写进审计记录。</small><button type="button" class="kbtn bad fill" data-confirm-back>确认退回</button></div>',
      )
      sheetEl.querySelector('[data-back]')?.remove()
      sheetEl.querySelector('[data-approve]')?.remove()
      return
    }
    if (hit(event, '[data-confirm-back]')) {
      const field = $<HTMLTextAreaElement>(sheetEl, '[data-reason]')
      const reason = field.value.trim()
      if (!reason) {
        field.focus()
        return
      }
      st[cur] = { ...s, status: 'back', reason }
      audit('退回', `${cur} v${s.version}`, reason)
      render()
      return
    }
    const regen = hit(event, '[data-regen]')
    if (regen instanceof HTMLButtonElement) {
      regen.disabled = true
      regen.textContent = '助手重新起草中…'
      audit('带说明重新生成', cur, s.reason)
      const w = cur
      scope.later(() => {
        st[w] = { status: 'wait', version: s.version + 1, changed: true }
        render()
      }, 1400)
    }
  })
  render()
  return () => {
    scope.dispose()
    root.innerHTML = ''
  }
}

/** //07 Pick approved members, publish a new edition, or re-enable an older one. */
export function mountRelease(root: HTMLElement): Cleanup {
  const scope = new Scope()
  let review: Record<string, ReviewStatus> = Object.fromEntries(
    NAMES.map((w) => [w, INITIAL[w] ?? 'wait']),
  )
  const editions = [
    { n: 1, count: 24 },
    { n: 2, count: 32 },
  ]
  let live = 2
  const picked = new Set<string>()
  const published = new Set<string>()
  root.innerHTML =
    '<div class="composer"><div><ul class="members" data-members></ul><div class="act-row"><button type="button" class="kbtn" data-activate>发布为新版本</button><span class="done-note" data-hint></span></div></div><div><ul class="rel" data-rel></ul><p class="done-note rel-note" data-rel-note></p></div></div>'
  const members = $(root, '[data-members]')
  const rel = $(root, '[data-rel]')
  const note = $(root, '[data-rel-note]')
  const latest = () => editions[editions.length - 1] ?? { n: 0, count: 0 }

  const render = () => {
    for (const w of NAMES) if (review[w] !== 'ok' || published.has(w)) picked.delete(w)
    members.innerHTML = NAMES.map((w) => {
      const pub = published.has(w)
      const ok = review[w] === 'ok' && !pub
      const [cls, text] = pub ? ['ok', '已发布'] : STATUS[review[w] ?? 'wait']
      return `<li class="${ok ? '' : 'dis'}"><input type="checkbox" data-m="${w}" ${ok ? '' : 'disabled'} ${picked.has(w) ? 'checked' : ''} aria-label="加入 ${w}"><span lang="en">${w}</span><span class="tagx ${cls}">${text}</span></li>`
    }).join('')
    const top = latest()
    $(root, '[data-hint]').textContent = picked.size
      ? `第 ${top.n + 1} 版 = 第 ${top.n} 版的 ${top.count} 个词 + 新加 ${picked.size} 个`
      : '只有已批准的词条能勾选。'
    $<HTMLButtonElement>(root, '[data-activate]').disabled = picked.size === 0
    rel.innerHTML = editions
      .slice()
      .reverse()
      .map(
        (e) =>
          `<li class="${e.n === live ? 'live' : ''}"><b>第 ${e.n} 版</b><span>${e.count} 个词${e.n === live ? ' · 生效中' : ''}</span>${e.n === live ? '<span class="tagx ok">练习端读取</span>' : `<button type="button" data-use="${e.n}">重新启用</button>`}</li>`,
      )
      .join('')
  }

  scope.onWindow<ReviewState>(REVIEW_EVENT, (detail) => {
    review = Object.fromEntries(NAMES.map((w) => [w, detail[w]?.status ?? 'wait']))
    render()
  })
  scope.on(root, 'change', (event) => {
    const box = hit(event, '[data-m]')
    if (!(box instanceof HTMLInputElement) || !box.dataset.m) return
    if (box.checked) picked.add(box.dataset.m)
    else picked.delete(box.dataset.m)
    render()
  })
  scope.on(root, 'click', (event) => {
    if (hit(event, '[data-activate]') && picked.size) {
      const top = latest()
      editions.push({ n: top.n + 1, count: top.count + picked.size })
      live = top.n + 1
      audit('发布', `托福·综合词汇 第 ${live} 版`, `新增 ${[...picked].join('、')}`)
      for (const w of picked) published.add(w)
      picked.clear()
      note.textContent = '已发布的版本不再改动。要修正内容，就审核新版本，再发一版。'
      render()
      return
    }
    const use = hit(event, '[data-use]')
    if (use) {
      const prev = live
      live = Number(use.dataset.use)
      audit('回滚', `托福·综合词汇 第 ${live} 版`, `从第 ${prev} 版切回`)
      note.textContent = `练习端改读第 ${live} 版。已经开始的练习，继续用第 ${prev} 版练完。`
      render()
    }
  })
  render()
  return () => {
    scope.dispose()
    root.innerHTML = ''
  }
}

/** //08 Seeded entries plus whatever the visitor does on this page. */
export function mountAuditLog(root: HTMLElement): Cleanup {
  const scope = new Scope()
  const seed: [time: string, who: string, action: string, target: string][] = [
    ['10:05', '你', '退回', 'vary v1 · 例句和词义不一致'],
    ['10:02', '你', '批准', 'tend v1、range v1、settle v1、attract v1'],
    ['09:13', '系统', '创建批次', '8 个词条排队生成'],
    ['09:12', '你', '确认方案', '校园生活 · 8 个词'],
  ]
  root.innerHTML = `<ol class="audit" data-list>${seed.map(([t, who, a, x]) => `<li><time>今天 ${t}</time><span>${who}</span><span><b>${a}</b> ${x}</span></li>`).join('')}</ol>`
  const list = $(root, '[data-list]')
  scope.onWindow<AuditEntry>('studio:audit', ({ action, target, note }) => {
    const time = new Date().toTimeString().slice(0, 5)
    list.insertAdjacentHTML(
      'afterbegin',
      `<li class="new"><time>今天 ${time}</time><span>你</span><span><b>${esc(action)}</b> ${esc(target)}${note ? ` · ${esc(note)}` : ''}</span></li>`,
    )
  })
  return () => {
    scope.dispose()
    root.innerHTML = ''
  }
}
