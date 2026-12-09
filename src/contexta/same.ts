// Act: one word, four contexts. Scroll drives which sense is on stage; a ring tracks the target word.
import { clamp, prefersReducedMotion, whileVisible } from '../shared/motion'

export function mountSame(same: HTMLElement, poses: string[]) {
  const reduced = prefersReducedMotion()
  const stage = same.querySelector<HTMLElement>('[data-same-stage]')
  const posEl = same.querySelector<HTMLElement>('[data-pos]')
  const ring = same.querySelector<HTMLElement>('[data-ring2]')
  const senseEls = [...same.querySelectorAll<HTMLElement>('.sense')]
  const tickEls = [...same.querySelectorAll<HTMLElement>('[data-ticks] li')]
  if (!stage || !posEl || !ring || !senseEls.length) return () => {}
  const parts = senseEls.map((el) => ({
    el,
    words: [...el.querySelectorAll<HTMLElement>('.w')],
    def: el.querySelector<HTMLElement>('.def'),
    cn: el.querySelector<HTMLElement>('.cn'),
    t: el.querySelector<HTMLElement>('.t'),
  }))
  const last = parts.length - 1
  let rx = 0
  let ry = 0
  let rs = 0
  let cur = -1

  const render = (dt = 1) => {
    const r = same.getBoundingClientRect()
    const p = clamp(-r.top / (same.offsetHeight - innerHeight))
    const slot = p * parts.length
    const idx = Math.min(last, Math.floor(slot))
    parts.forEach(({ el, words, def, cn }, k) => {
      const local = slot - k
      const enter = k === 0 ? 1 : clamp((local + 0.14) / 0.22)
      const exit = k === last ? 0 : clamp((local - 0.86) / 0.14)
      const n = words.length
      words.forEach((w, j) => {
        const o = clamp(enter * (1 + n * 0.05) - j * 0.05) * (1 - exit)
        w.style.opacity = String(o)
        w.style.transform = reduced ? '' : `translateY(${(1 - o) * 0.5}em)`
      })
      if (def) def.style.opacity = String(enter * (1 - exit))
      if (cn) cn.style.opacity = String(clamp(enter * 1.6 - 0.6) * (1 - exit))
      el.style.visibility = enter * (1 - exit) > 0.001 ? 'visible' : 'hidden'
    })
    if (idx !== cur) {
      cur = idx
      for (const [i, t] of tickEls.entries()) t.classList.toggle('on', i === idx)
      posEl.textContent = poses[idx] ?? ''
    }
    const t = parts[idx]?.t
    if (!t) return
    const sr = stage.getBoundingClientRect()
    const b = t.getBoundingClientRect()
    const size = Math.max(b.width, b.height) + 34
    const gx = b.left - sr.left + b.width / 2 - size / 2
    const gy = b.top - sr.top + b.height / 2 - size / 2
    const k = reduced ? 1 : 1 - Math.exp(-9 * dt)
    rx += (gx - rx) * k
    ry += (gy - ry) * k
    rs += (size - rs) * k
    ring.style.width = ring.style.height = `${rs}px`
    ring.style.transform = `translate(${rx}px, ${ry}px)`
  }

  document.fonts.ready.then(() => render())
  return whileVisible(same, (dt) => render(dt))
}
