type Point = { x: number; y: number }

const INTRO_SECONDS = 1.9
const easeOut = (t: number) => 1 - (1 - t) ** 3

type Geometry = {
  width: number
  height: number
  mobile: boolean
  center: Point
  start: Point
  end: Point
  scale: number
}

function drawLens(
  ctx: CanvasRenderingContext2D,
  geometry: Geometry,
  brass: string,
  time: number,
  step: number,
  intro: number,
) {
  const { width, height, mobile, center, start, end, scale } = geometry
  const { x: cx, y: cy } = center
  ctx.clearRect(0, 0, width, height)

  const halo = ctx.createRadialGradient(cx, cy, 14, cx, cy, width * (mobile ? 0.72 : 0.35))
  halo.addColorStop(0, `color-mix(in srgb, ${brass} ${(19 * intro).toFixed(1)}%, transparent)`)
  halo.addColorStop(0.55, `color-mix(in srgb, ${brass} ${(5 * intro).toFixed(1)}%, transparent)`)
  halo.addColorStop(1, 'transparent')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, width, height)

  const arcs = mobile
    ? [
        { radius: 158, start: -Math.PI * 0.88, span: Math.PI * 1.24, opacity: 0.34, drift: 0.05 },
        { radius: 224, start: -Math.PI * 0.8, span: Math.PI * 0.6, opacity: 0.3, drift: 0 },
        { radius: 224, start: Math.PI * 0.14, span: Math.PI * 0.72, opacity: 0.2, drift: 0 },
        { radius: 278, start: -Math.PI * 0.74, span: Math.PI * 0.48, opacity: 0.2, drift: 0 },
      ]
    : [
        { radius: 210, start: -0.62, span: Math.PI * 1.54, opacity: 0.34, drift: 0.08 },
        { radius: 316, start: 1.18, span: Math.PI * 1.36, opacity: 0.25, drift: -0.06 },
        { radius: 426, start: 2.34, span: Math.PI * 1.22, opacity: 0.2, drift: 0.08 },
      ]

  ctx.strokeStyle = brass
  ctx.lineWidth = 1.1
  // Intro: arcs sweep open one after another, then the stream draws toward the device.
  const stage = (from: number, to: number) => Math.min(1, Math.max(0, (intro - from) / (to - from)))
  for (const [index, arc] of arcs.entries()) {
    const reveal = easeOut(stage(index * 0.12, 0.55 + index * 0.12))
    if (reveal <= 0) continue
    const rotation = arc.start + time * arc.drift
    ctx.globalAlpha = arc.opacity
    ctx.beginPath()
    ctx.arc(
      cx,
      cy,
      arc.radius * scale * (0.9 + reveal * 0.1),
      rotation,
      rotation + arc.span * reveal,
    )
    ctx.stroke()
  }
  const streamReveal = easeOut(stage(0.4, 0.85))
  const dotReveal = stage(0.75, 1)
  if (streamReveal <= 0) {
    ctx.globalAlpha = 1
    return
  }

  // Optical stream from the editorial steps to the edge of the real device.
  const destination = { x: end.x, y: end.y + (mobile ? 0 : (step - 1) * 14) }

  const control = {
    x: (start.x + destination.x) / 2,
    y: (start.y + destination.y) / 2 - (mobile ? 0 : 16),
  }
  ctx.globalAlpha = 0.36
  ctx.setLineDash(mobile ? [2.5, 3.5] : [4, 5])
  const pointAt = (t: number) => {
    const inv = 1 - t
    return {
      x: inv * inv * start.x + 2 * inv * t * control.x + t * t * destination.x,
      y: inv * inv * start.y + 2 * inv * t * control.y + t * t * destination.y,
    }
  }
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  if (streamReveal >= 1) {
    ctx.quadraticCurveTo(control.x, control.y, destination.x, destination.y)
  } else {
    for (let i = 1; i <= 32; i++) {
      const p = pointAt((i / 32) * streamReveal)
      ctx.lineTo(p.x, p.y)
    }
  }
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = brass
  const spacing = [0.16, 0.4, 0.66, 0.92]
  for (const [index, offset] of spacing.entries()) {
    const t = (offset + time * 0.19) % 1
    const { x, y } = pointAt(t)
    ctx.globalAlpha = (0.34 + t * 0.62) * dotReveal
    ctx.beginPath()
    ctx.arc(x, y, (mobile ? 1.7 : 2.2) + index * (mobile ? 0.72 : 0.85), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

export function mountHeroMotion(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('.home-hero-canvas')
  const device = root.querySelector('.home-device')
  const strip = root.querySelector('.home-loom-strip')
  const pill = root.querySelector('.home-loom-pill')
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx || !device || !strip || !pill) return

  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let geometry: Geometry | undefined
  let brass = ''
  let visible = false
  let frame = 0
  let elapsed = 0
  let lastTime = 0
  let step = Number(root.dataset.step ?? 0)

  const render = () => {
    if (!geometry) return
    const intro = motion.matches ? 1 : Math.min(1, elapsed / INTRO_SECONDS)
    drawLens(ctx, geometry, brass, elapsed, step, intro)
  }

  const measure = () => {
    const bounds = root.getBoundingClientRect()
    const phone = device.getBoundingClientRect()
    const mobile = strip.getBoundingClientRect().width === 0
    const source = (mobile ? pill : strip).getBoundingClientRect()
    const center = {
      x: phone.left - bounds.left + phone.width / 2,
      y: phone.top - bounds.top + phone.height / 2,
    }

    geometry = {
      width: bounds.width,
      height: bounds.height,
      mobile,
      center,
      scale: phone.width / (mobile ? 212 : 244),
      start: mobile
        ? { x: center.x, y: source.bottom - bounds.top + 4 }
        : { x: source.right - bounds.left + 8, y: source.top - bounds.top + source.height / 2 },
      end: mobile
        ? { x: center.x, y: phone.top - bounds.top - 4 }
        : { x: phone.left - bounds.left - 8, y: center.y },
    }

    brass = getComputedStyle(root).getPropertyValue('--brass').trim()
    const dpr = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(bounds.width * dpr)
    canvas.height = Math.round(bounds.height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    render()
  }

  const animate = (now: number) => {
    const dt = lastTime ? Math.min(now - lastTime, 50) / 1000 : 0
    elapsed += dt
    lastTime = now
    // Ease the stream toward the hovered Loom step instead of jumping.
    step += (Number(root.dataset.step ?? 0) - step) * Math.min(1, dt * 9)
    render()
    frame = requestAnimationFrame(animate)
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
    lastTime = 0
  }

  const sync = () => {
    if (!visible || document.hidden) {
      stop()
      return
    }
    if (motion.matches) {
      stop()
      elapsed = 0
      step = Number(root.dataset.step ?? 0)
      render()
    } else if (!frame) {
      frame = requestAnimationFrame(animate)
    }
  }

  const refresh = () => {
    if (visible && !document.hidden) measure()
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false
    refresh()
    sync()
  })
  observer.observe(root)
  const resize = new ResizeObserver(refresh)
  resize.observe(root)
  resize.observe(device)
  resize.observe(strip)
  resize.observe(pill)
  const onVisibility = () => {
    refresh()
    sync()
  }
  document.addEventListener('visibilitychange', onVisibility)
  addEventListener('themechange', refresh)
  motion.addEventListener('change', sync)

  return () => {
    stop()
    observer.disconnect()
    resize.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    removeEventListener('themechange', refresh)
    motion.removeEventListener('change', sync)
  }
}
