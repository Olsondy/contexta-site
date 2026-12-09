// Hero: a wall of real context sentences, read through a lens.
// Mouse: the lens follows the cursor. Touch: drag the lens by its glass (the rest still scrolls) or tap to send it.
import { clamp, prefersReducedMotion } from '../shared/motion'

export type WallSentence = { en: string; t: string; zh: string; w: string }

export function mountLens(hero: HTMLElement, order: WallSentence[]) {
  const reduced = prefersReducedMotion()
  const q = <T extends Element>(sel: string) => hero.querySelector<T & HTMLElement>(sel)
  const wall = q<HTMLElement>('[data-wall]')
  const lens = q<HTMLElement>('[data-lens]')
  const lensWall = q<HTMLElement>('[data-wall-lens]')
  const ring = q<HTMLElement>('[data-ring]')
  const cap = q<HTMLElement>('[data-cap]')
  const grip = q<HTMLElement>('[data-grip]')
  const claim = q<HTMLElement>('.claim')
  if (!wall || !lens || !lensWall || !ring || !cap || !grip || !claim) return () => {}
  const lensSpans = [...lensWall.querySelectorAll<HTMLElement>('.s')]

  let W = 0
  let H = 0
  let R = 120
  let yMax = 0
  let claimTop = 0
  let x = 0
  let y = 0
  let tx = 0
  let ty = 0
  let angle = 0
  let lastInput = -1e9
  let active = -1
  let lastHit = 0
  let held: { id: number; dx: number; dy: number } | null = null
  let idleMs = 2600
  let running = false
  let prev = 0
  let raf = 0
  let alive = true

  const measure = () => {
    W = hero.clientWidth
    H = hero.clientHeight
    R = clamp(Math.min(W, H) * 0.15, 78, 168)
    // Keep the lens and its two-line caption clear of the headline block.
    claimTop = claim.offsetTop
    yMax = Math.max(96 + R * 0.4, Math.min(H * 0.56, claimTop - R - 14 - 80))
  }
  const bounds = (px: number, py: number): [number, number] => [
    clamp(px, Math.min(R + 8, W / 2), Math.max(W / 2, W - R - 8)),
    clamp(py, 96 + R * 0.4, yMax),
  ]
  const setTarget = (cx: number, cy: number) => {
    const r = hero.getBoundingClientRect()
    ;[tx, ty] = bounds(cx - r.left, cy - r.top)
    lastInput = performance.now()
  }
  const touched = () => {
    hero.classList.add('touched')
    idleMs = 6000
  }

  const onHeroMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') setTarget(e.clientX, e.clientY)
  }
  const onGripDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return
    grip.setPointerCapture(e.pointerId)
    const r = hero.getBoundingClientRect()
    held = { id: e.pointerId, dx: e.clientX - r.left - x, dy: e.clientY - r.top - y }
    touched()
    lastInput = performance.now()
  }
  const onGripMove = (e: PointerEvent) => {
    if (held && e.pointerId === held.id) setTarget(e.clientX - held.dx, e.clientY - held.dy)
  }
  const onGripUp = (e: PointerEvent) => {
    if (held && e.pointerId === held.id) held = null
  }
  const onClick = (e: MouseEvent) => {
    const t = e.target as Element | null
    if (t === grip || t?.closest('a, button')) return
    setTarget(e.clientX, e.clientY)
    touched()
  }

  const hit = () => {
    const r = hero.getBoundingClientRect()
    // Probe the centre and just above/below it, so the gap between lines does not blank the caption.
    let el: HTMLElement | undefined
    for (const dy of [0, -10, 10]) {
      el = document
        .elementsFromPoint(r.left + x, r.top + y + dy)
        .find((n): n is HTMLElement => n.classList.contains('s') && wall.contains(n))
      if (el) break
    }
    if (!el) return
    const i = Number(el.dataset.i)
    if (i === active) return
    lensSpans[active]?.classList.remove('on')
    active = i
    lensSpans[i]?.classList.add('on')
    cap.textContent = order[i]?.zh ?? ''
  }
  const paint = () => {
    lens.style.clipPath = `circle(${R}px at ${x}px ${y}px)`
    lensWall.style.transformOrigin = `${x}px ${y}px`
    lensWall.style.transform = 'scale(1.18)'
    ring.style.width = ring.style.height = `${R * 2}px`
    ring.style.transform = `translate(${x - R}px, ${y - R}px) rotate(${angle}rad)`
    const cw = cap.offsetWidth
    const ch = cap.offsetHeight
    const below = y + R + 14 + ch < claimTop - 8
    const cx = clamp(x - cw * 0.3, 16, W - cw - 16)
    cap.style.transform = `translate(${cx}px, ${below ? y + R + 14 : y - R - 14 - ch}px)`
    grip.style.width = grip.style.height = `${R * 2}px`
    grip.style.transform = `translate(${x - R}px, ${y - R}px)`
  }

  const tick = (now: number) => {
    if (!running) return
    const dt = Math.min(0.05, (now - prev) / 1000 || 0.016)
    prev = now
    if (!held && now - lastInput > idleMs) {
      const t = now / 1000
      ;[tx, ty] = bounds(
        W * (0.5 + 0.34 * Math.sin(t * 0.23)),
        H * (0.36 + 0.14 * Math.sin(t * 0.37 + 1.2)),
      )
    }
    const k = 1 - Math.exp(-7 * dt)
    const vx = (tx - x) * k
    const vy = (ty - y) * k
    x += vx
    y += vy
    if (Math.hypot(vx, vy) / dt > 30)
      angle += (Math.atan2(vy, vx) - Math.PI * 0.25 - angle) * (1 - Math.exp(-3 * dt))
    if (now - lastHit > 90) {
      hit()
      lastHit = now
    }
    paint()
    raf = requestAnimationFrame(tick)
  }
  const start = () => {
    if (running || reduced) return
    running = true
    prev = performance.now()
    raf = requestAnimationFrame(tick)
  }
  const placeStatic = () => {
    const first = [...wall.querySelectorAll<HTMLElement>('.s')].find(
      (s) => order[Number(s.dataset.i)]?.w === 'deposit',
    )
    if (!first) return
    const r = hero.getBoundingClientRect()
    const b = first.getBoundingClientRect()
    ;[x, y] = bounds(b.left - r.left + b.width * 0.35, b.top - r.top + 20)
    hit()
    paint()
  }
  const onResize = () => {
    measure()
    if (reduced) placeStatic()
  }

  hero.addEventListener('pointermove', onHeroMove)
  hero.addEventListener('click', onClick)
  grip.addEventListener('pointerdown', onGripDown)
  grip.addEventListener('pointermove', onGripMove)
  grip.addEventListener('pointerup', onGripUp)
  grip.addEventListener('pointercancel', onGripUp)
  addEventListener('resize', onResize)
  const io = new IntersectionObserver(([e]) => {
    if (e?.isIntersecting) start()
    else running = false
  })
  io.observe(hero)
  measure()
  document.fonts.ready.then(() => {
    if (!alive) return
    measure()
    ;[x, y] = bounds(W * 0.5, H * 0.36)
    tx = x
    ty = y
    if (reduced) placeStatic()
    else start()
  })

  return () => {
    alive = false
    running = false
    cancelAnimationFrame(raf)
    io.disconnect()
    hero.removeEventListener('pointermove', onHeroMove)
    hero.removeEventListener('click', onClick)
    grip.removeEventListener('pointerdown', onGripDown)
    grip.removeEventListener('pointermove', onGripMove)
    grip.removeEventListener('pointerup', onGripUp)
    grip.removeEventListener('pointercancel', onGripUp)
    removeEventListener('resize', onResize)
  }
}
