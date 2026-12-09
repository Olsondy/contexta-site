// Word-card deck: drag to throw, tap to flip, springs, hover tilt.
import type { Example, Sense, Word } from '../content/words'
import { clamp, prefersReducedMotion, whileVisible } from '../shared/motion'

const POSZH: Record<string, string> = {
  'n.': '名词',
  'v.': '动词',
  'adj.': '形容词',
  'adv.': '副词',
}
const pad = (n: number) => String(n).padStart(2, '0')
export const esc = (s: string) =>
  s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] ?? c)
export const mark = (en: string, t: string) =>
  esc(en).replace(new RegExp(`\\b(${t})\\b`, 'i'), '<span class="t">$1</span>')

const front = (w: Word, i: number, n: number) => {
  const poses = [...new Set(w.senses.map((s) => s.pos))]
  return `<div class="face front"><p class="meta"><span>托福·综合词汇</span><span>${pad(i + 1)} / ${pad(n)}</span></p><p class="word" lang="en">${w.word}</p><p class="poses">${poses.map((p) => `<span>${POSZH[p] ?? p}</span>`).join('')}<span>${w.senses.length} 个词义</span></p></div>`
}
const back = (word: string, sense: Sense, ex: Example) =>
  `<div class="face back"><p class="meta"><span lang="en">${word}</span><span>语境</span></p><p class="def"><b>${sense.pos}</b>${sense.zh}</p><p class="en" lang="en">${mark(ex.en, ex.t)}</p><p class="cn">${ex.zh}</p></div>`

type Axis = { x: number; v: number }
type Card = {
  el: HTMLDivElement
  x: Axis
  y: Axis
  r: Axis
  f: Axis
  tx: number
  ty: number
  flip: number
  seed: number
  flying: boolean
}

// Underdamped spring step for one axis.
const spring = (s: Axis, target: number, k: number, c: number, dt: number) => {
  s.v += (-(s.x - target) * k - s.v * c) * dt
  s.x += s.v * dt
}

export function mountDeck(
  deckEl: HTMLElement,
  words: Word[],
  { onFlip }: { onFlip?: (flipped: boolean) => void } = {},
) {
  const reduced = prefersReducedMotion()
  const timers: number[] = []
  const cards: Card[] = words.map((w, i) => {
    const el = document.createElement('div')
    el.className = 'card'
    el.setAttribute('role', 'button')
    el.setAttribute('aria-label', `词卡 ${w.word}，轻点翻面`)
    el.tabIndex = -1
    const s0 = w.senses[0]
    const ex0 = s0?.examples[0]
    el.innerHTML = front(w, i, words.length) + (s0 && ex0 ? back(w.word, s0, ex0) : '')
    deckEl.appendChild(el)
    return {
      el,
      x: { x: 0, v: 0 },
      y: { x: 0, v: 0 },
      r: { x: 0, v: 0 },
      f: { x: 0, v: 0 },
      tx: 0,
      ty: 0,
      flip: 0,
      seed: ((i * 37) % 11) / 11 - 0.5,
      flying: false,
    }
  })
  if (!cards.length) return () => {}
  let order = cards.slice()
  const top = () => order[0] as Card
  const restOf = (c: Card, depth: number) => ({
    x: depth * 4,
    y: depth * 7,
    r: c.seed * 6 + depth * 1.2,
    s: 1 - depth * 0.035,
  })
  const syncFocus = () =>
    order.forEach((c, i) => {
      c.el.style.zIndex = String(100 - i)
      c.el.tabIndex = i === 0 ? 0 : -1
    })
  syncFocus()

  type Drag = {
    c: Card
    id: number
    sx: number
    sy: number
    ox: number
    oy: number
    t: number
    vx: number
    vy: number
    lx: number
    ly: number
    lt: number
    moved: number
  }
  let drag: Drag | null = null
  let lastInteract = performance.now()
  let hover: { gx: number; gy: number } | null = null
  const flip = (c: Card) => {
    c.flip = c.flip ? 0 : 1
    onFlip?.(!!c.flip)
  }
  const toss = (c: Card, vx: number, vy: number) => {
    c.flying = true
    c.x.v = vx
    c.y.v = vy
    c.r.v = Math.sign(vx || 1) * 400
    order = order.slice(1).concat(c)
    syncFocus()
    c.el.style.zIndex = '200'
    if (c.flip) onFlip?.(false)
    timers.push(window.setTimeout(() => (c.el.style.zIndex = '1'), 260))
    timers.push(
      window.setTimeout(() => {
        c.flying = false
        c.flip = 0
        syncFocus()
      }, 420),
    )
  }

  const onDown = (e: PointerEvent) => {
    const c = top()
    if (!(e.target instanceof Node) || !c.el.contains(e.target)) return
    c.el.setPointerCapture(e.pointerId)
    const now = performance.now()
    drag = {
      c,
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      ox: c.x.x,
      oy: c.y.x,
      t: now,
      vx: 0,
      vy: 0,
      lx: e.clientX,
      ly: e.clientY,
      lt: now,
      moved: 0,
    }
    lastInteract = now
  }
  const onMove = (e: PointerEvent) => {
    if (!drag) {
      const r = top().el.getBoundingClientRect()
      const inside =
        e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom
      hover =
        inside && e.pointerType === 'mouse'
          ? { gx: (e.clientX - r.left) / r.width, gy: (e.clientY - r.top) / r.height }
          : null
      return
    }
    if (e.pointerId !== drag.id) return
    const now = performance.now()
    const dt = Math.max(1, now - drag.lt) / 1000
    drag.vx = drag.vx * 0.6 + ((e.clientX - drag.lx) / dt) * 0.4
    drag.vy = drag.vy * 0.6 + ((e.clientY - drag.ly) / dt) * 0.4
    drag.lx = e.clientX
    drag.ly = e.clientY
    drag.lt = now
    drag.c.x.x = drag.ox + e.clientX - drag.sx
    drag.c.y.x = drag.oy + e.clientY - drag.sy
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy))
    lastInteract = now
  }
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const { c, vx, vy, moved } = drag
    const quick = performance.now() - drag.t < 320
    drag = null
    if (moved < 6 && quick) return flip(c)
    const dist = Math.hypot(c.x.x, c.y.x)
    const speed = Math.hypot(vx, vy)
    if (speed > 800 || dist > 150) {
      const dir =
        speed > 200 ? [vx / speed, vy / speed] : [c.x.x / (dist || 1), c.y.x / (dist || 1)]
      const v = Math.max(speed, 1600)
      toss(c, (dir[0] ?? 0) * v, (dir[1] ?? 0) * v)
    } else {
      c.x.v = vx * 0.3
      c.y.v = vy * 0.3
    }
  }
  const onLeave = () => {
    hover = null
  }
  const onKey = (e: KeyboardEvent) => {
    const c = top()
    if (e.target !== c.el) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      flip(c)
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      toss(c, (e.key === 'ArrowRight' ? 1 : -1) * 1800, -200)
      timers.push(window.setTimeout(() => top().el.focus(), 430))
    }
  }
  deckEl.addEventListener('pointerdown', onDown)
  deckEl.addEventListener('pointermove', onMove)
  deckEl.addEventListener('pointerup', onUp)
  deckEl.addEventListener('pointercancel', onUp)
  deckEl.addEventListener('pointerleave', onLeave)
  deckEl.addEventListener('keydown', onKey)

  const render = (dt: number, now: number) => {
    // Idle invitation: the top card nudges once in a while.
    if (!reduced && !drag && now - lastInteract > 3200) {
      top().x.v += 520
      top().r.v += 60
      lastInteract = now - 400
    }
    order.forEach((c, depth) => {
      const rest = restOf(c, Math.min(depth, 4))
      const held = drag?.c === c
      if (c.flying) {
        c.x.x += c.x.v * dt
        c.y.x += c.y.v * dt
        c.r.x += c.r.v * dt
      } else if (!held) {
        spring(c.x, rest.x, 170, 16, dt)
        spring(c.y, rest.y, 170, 16, dt)
        spring(c.r, rest.r, 140, 14, dt)
      } else if (drag) {
        c.r.x += (c.x.x * 0.05 + drag.vx * 0.004 - c.r.x) * (1 - Math.exp(-12 * dt))
      }
      if (reduced) {
        c.f.x = c.flip
        c.f.v = 0
      } else spring(c.f, c.flip, 120, 13, dt)
      const isTop = depth === 0
      const tiltX =
        isTop && hover && !drag
          ? (0.5 - hover.gy) * 14
          : held && drag
            ? clamp(-drag.vy * 0.006, -14, 14)
            : 0
      const tiltY =
        isTop && hover && !drag
          ? (hover.gx - 0.5) * 16
          : held && drag
            ? clamp(drag.vx * 0.006, -16, 16)
            : 0
      c.tx += (tiltX - c.tx) * (1 - Math.exp(-10 * dt))
      c.ty += (tiltY - c.ty) * (1 - Math.exp(-10 * dt))
      const scale = held ? 1.03 : rest.s
      c.el.style.transform = `translate3d(${c.x.x}px, ${c.y.x}px, 0) rotateZ(${c.r.x}deg) rotateX(${c.tx}deg) rotateY(${c.ty + c.f.x * 180}deg) scale(${scale})`
      c.el.style.opacity = depth > 4 && !c.flying ? '0' : '1'
      if (isTop && hover) {
        c.el.style.setProperty('--gx', `${hover.gx * 100}%`)
        c.el.style.setProperty('--gy', `${hover.gy * 100}%`)
      }
      c.el.style.setProperty('--glow', isTop && (hover || drag) ? '1' : '0')
    })
  }

  render(1 / 60, performance.now())
  const stop = whileVisible(deckEl, (dt, now) => render(Math.min(1 / 30, dt), now))
  return () => {
    stop()
    for (const t of timers) clearTimeout(t)
    deckEl.removeEventListener('pointerdown', onDown)
    deckEl.removeEventListener('pointermove', onMove)
    deckEl.removeEventListener('pointerup', onUp)
    deckEl.removeEventListener('pointercancel', onUp)
    deckEl.removeEventListener('pointerleave', onLeave)
    deckEl.removeEventListener('keydown', onKey)
    for (const c of cards) c.el.remove()
  }
}
