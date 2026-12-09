// Shared pieces of the Edition Loom demos: cleanup scope, DOM helpers, sample data, the draft sheet.
import { WORDS, type Word } from '../../content/words'
import { type AssistantAvatarState, type Avatar, mountAvatar } from '../avatar/mount'

/** Collects timers, listeners, observers and avatars so a demo can be torn down completely. */
export class Scope {
  #undo: (() => void)[] = []
  add(fn: () => void) {
    this.#undo.push(fn)
  }
  later(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms)
    this.add(() => clearTimeout(id))
    return id
  }
  on<K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    fn: (event: HTMLElementEventMap[K]) => void,
  ) {
    target.addEventListener(type, fn)
    this.add(() => target.removeEventListener(type, fn))
  }
  onWindow<T>(type: string, fn: (detail: T) => void) {
    const handler = (event: Event) => fn((event as CustomEvent<T>).detail)
    addEventListener(type, handler)
    this.add(() => removeEventListener(type, handler))
  }
  avatar(svg: SVGSVGElement, state: AssistantAvatarState = 'idle'): Avatar {
    const avatar = mountAvatar(svg, state)
    this.add(() => avatar.dispose())
    return avatar
  }
  /** Runs `fn` once, the first time `el` is at least `threshold` visible. */
  firstSeen(el: Element, threshold: number, fn: () => void) {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        io.disconnect()
        fn()
      },
      { threshold },
    )
    io.observe(el)
    this.add(() => io.disconnect())
  }
  dispose() {
    for (const fn of this.#undo.splice(0).reverse()) fn()
  }
}

export function $<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector)
  if (!el) throw new Error(`Missing ${selector}`)
  return el
}

/** The element matching `selector` that an event came from, if any. */
export const hit = (event: Event, selector: string) =>
  event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null

export const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c)

export const mark = (en: string, t: string) =>
  esc(en).replace(new RegExp(`\\b(${t}\\w*)\\b`, 'i'), '<span class="t">$1</span>')

export const NAMES = WORDS.map((w) => w.word)

export function word(name: string): Word {
  const found = WORDS.find((w) => w.word === name)
  if (!found) throw new Error(`Unknown word ${name}`)
  return found
}

export function at<T>(list: readonly T[], i: number): T {
  const item = list[i]
  if (item === undefined) throw new Error(`Index ${i} out of range`)
  return item
}

export const LETTERS = 'ABCD'

// deposit carries the full sample from the Contexta page; the others show their card and a question.
export const DEPOSIT = {
  reading:
    'To borrow a telescope from the campus observatory, Amir left a deposit that would be returned when he brought the instrument back undamaged.',
  readingZh:
    '为了从校园天文台借用望远镜，阿米尔交了一笔押金；在他完好无损地归还仪器后，这笔钱会退还。',
  q: 'What does deposit mean in this context?',
  opts: [
    'A rental fee kept by the observatory.',
    'The full price paid to own the telescope.',
    'A payment for repairing an already broken telescope.',
    'Money held as security for the borrowed telescope.',
  ],
  right: 3,
  why: '钱会在仪器完好归还后退还，说明它是借用设备时提供的担保。B 是购买，C 文中没有损坏或维修。',
  contrast: 'A 与 D 最像：租金交了就不退，押金满足条件后退还。',
}

export const REQUEST =
  '给「托福·综合词汇」补 8 个校园生活场景的词。每个词一篇短阅读，再配语境题和解析。'

export const options = (opts: readonly string[], right: number, en = true) =>
  `<ol>${opts
    .map(
      (o, i) =>
        `<li class="${i === right ? 'right' : ''}"${en ? ' lang="en"' : ''}><b>${at([...LETTERS], i)}</b>${o}</li>`,
    )
    .join('')}</ol>`

export type ReviewStatus = 'wait' | 'ok' | 'back'
export const STATUS: Record<ReviewStatus, [cls: string, label: string]> = {
  wait: ['wait', '待审核'],
  ok: ['ok', '已批准'],
  back: ['bad', '已退回'],
}

export const wordCard = (name: string) => {
  const sense = at(word(name).senses, 0)
  const ex = at(sense.examples, 0)
  return `<p class="def"><b>${sense.pos}</b>${sense.zh}</p><p class="en" lang="en">${mark(ex.en, ex.t)}</p><p>${ex.zh}</p>`
}

/** One draft as the review sheet shows it. */
export function draft(
  name: string,
  {
    version = 1,
    status = 'wait',
    changed = false,
  }: { version?: number; status?: ReviewStatus; changed?: boolean },
) {
  const [cls, label] = STATUS[status]
  const head = `<div class="sheet-head"><span class="w" lang="en">${name}</span><span class="meta"><span class="tagx who"><svg data-mini-av></svg>助手起草</span><span class="tagx">v${version}</span><span class="tagx ${cls}">${label}</span></span></div>`
  const card = `<div class="part"><h4>词卡</h4><div>${wordCard(name)}</div></div>`
  if (name === 'deposit') {
    const reading = changed
      ? 'To borrow a telescope from the campus observatory, Amir left a <span class="t">deposit</span> <span class="changed">that the observatory would return once the instrument came back undamaged</span>.'
      : mark(DEPOSIT.reading, 'deposit')
    return `${head}<div class="sheet-body">${card}<div class="part"><h4>阅读</h4><div><p class="en" lang="en">${reading}</p><p>${DEPOSIT.readingZh}</p></div></div><div class="part"><h4>语境题</h4><div><p class="en" lang="en">${DEPOSIT.q}</p>${options(DEPOSIT.opts, DEPOSIT.right)}</div></div><div class="part"><h4>解析</h4><p>${DEPOSIT.why}</p></div><div class="part"><h4>易混辨析</h4><p>${DEPOSIT.contrast}</p></div></div>`
  }
  const w = word(name)
  const sense = at(w.senses, 0)
  const ex = at(sense.examples, 0)
  const second = sense.examples[1] ?? ex
  const distractor = at(word(at(NAMES, (NAMES.indexOf(name) + 3) % NAMES.length)).senses, 0).zh
  const opts = [sense.zh, ...w.senses.slice(1, 3).map((s) => s.zh), distractor].slice(0, 4)
  return `${head}<div class="sheet-body">${card}<div class="part"><h4>语境题</h4><div><p class="en" lang="en">${mark(second.en, ex.t)}</p><p>${name} 在此语境中是什么意思？</p>${options(opts, 0, false)}</div></div><div class="part"><h4>解析</h4><p>${second.zh}</p></div></div>`
}

/** Mounts idle avatars into `[data-mini-av]` slots; returns them so a re-render can dispose them. */
export const miniAvatars = (root: ParentNode) =>
  [...root.querySelectorAll<SVGSVGElement>('svg[data-mini-av]')].map((svg) => mountAvatar(svg))

/** Audit entries travel as window events, so the log at the end reflects what the visitor did. */
export type AuditEntry = { action: string; target: string; note?: string }
export const audit = (action: string, target: string, note = '') =>
  dispatchEvent(new CustomEvent<AuditEntry>('studio:audit', { detail: { action, target, note } }))
