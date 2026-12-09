// Promo film as part of the page: the room canvas carries the frame's live edge colours outward,
// so the film's own ground (paper, or the dark-mode segment) becomes the page around it.
import { PROMO } from '../content/site'
import { prefersReducedMotion } from '../shared/motion'

const EDGE = 16 // source pixels averaged for each outer strip

export function mountFilm(section: HTMLElement) {
  const reduced = prefersReducedMotion()
  const figure = section.querySelector<HTMLElement>('[data-promo]')
  const video = section.querySelector<HTMLVideoElement>('video')
  const room = section.querySelector<HTMLCanvasElement>('[data-promo-room]')
  const ctx = room?.getContext('2d')
  if (!figure || !video || !room || !ctx) return () => {}

  // React does not serialise `muted`; set it before any play() so autoplay is allowed.
  video.muted = true
  video.defaultMuted = true

  // The cut follows the same media query as the CSS frame, and swaps if the screen crosses it.
  const wide = matchMedia(PROMO.wideQuery)
  const pick = () => {
    const cut = wide.matches ? PROMO.wide : PROMO.tall
    if (video.getAttribute('src') === cut.src) return
    const playing = !video.paused
    video.poster = cut.poster
    video.src = cut.src
    if (playing) video.play().catch(() => {})
  }
  pick()
  wide.addEventListener('change', pick)

  // Tone probe: a 1×1 canvas read on the CPU, so the room canvas itself stays on the GPU.
  const probe = document.createElement('canvas')
  probe.width = probe.height = 1
  const probeCtx = probe.getContext('2d', { willReadFrequently: true })

  let g: { W: number; H: number; x: number; y: number; w: number; h: number } | null = null
  let lastTone = 0
  let visible = false
  let raf = 0

  // Draw the frame where the video sits, then stretch its outer strips to the room's edges.
  const paint = () => {
    if (!g || video.readyState < 2) return
    const { W, H, x, y, w, h } = g
    const vw = video.videoWidth
    const vh = video.videoHeight
    const r = x + w
    const b = y + h
    const e = EDGE
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(video, 0, 0, vw, vh, x, y, w, h)
    ctx.drawImage(video, 0, 0, e, vh, 0, y, x, h)
    ctx.drawImage(video, vw - e, 0, e, vh, r, y, W - r, h)
    ctx.drawImage(video, 0, 0, vw, e, x, 0, w, y)
    ctx.drawImage(video, 0, vh - e, vw, e, x, b, w, H - b)
    ctx.drawImage(video, 0, 0, e, e, 0, 0, x, y)
    ctx.drawImage(video, vw - e, 0, e, e, r, 0, W - r, y)
    ctx.drawImage(video, 0, vh - e, e, e, 0, b, x, H - b)
    ctx.drawImage(video, vw - e, vh - e, e, e, r, b, W - r, H - b)
    const now = performance.now()
    if (now - lastTone < 300) return
    lastTone = now
    if (!probeCtx) return
    try {
      // The sound button sits near the frame's lower right; match its tone to what is behind it.
      probeCtx.drawImage(video, vw * 0.85, vh * 0.85, vw * 0.1, vh * 0.1, 0, 0, 1, 1)
      const [R = 0, G = 0, B = 0] = probeCtx.getImageData(0, 0, 1, 1).data
      figure.dataset.tone = 0.2126 * R + 0.7152 * G + 0.0722 * B < 110 ? 'dark' : 'light'
    } catch {}
  }
  const layout = () => {
    const s = section.getBoundingClientRect()
    const v = video.getBoundingClientRect()
    if (!s.width) return
    const W = 48
    const H = Math.max(2, Math.round((W * s.height) / s.width))
    const k = W / s.width
    room.width = W
    room.height = H
    g = { W, H, x: (v.left - s.left) * k, y: (v.top - s.top) * k, w: v.width * k, h: v.height * k }
    paint()
  }
  const tick = () => {
    if (!visible) return
    if (!video.paused) paint()
    raf = requestAnimationFrame(tick)
  }

  const ro = new ResizeObserver(layout)
  ro.observe(section)
  video.addEventListener('loadeddata', layout)
  video.addEventListener('seeked', paint)
  const roomIo = new IntersectionObserver(([e]) => {
    const was = visible
    visible = !!e?.isIntersecting
    if (visible && !was) {
      layout()
      raf = requestAnimationFrame(tick)
    }
  })
  roomIo.observe(section)

  let playIo: IntersectionObserver | null = null
  if (reduced) video.controls = true
  else {
    playIo = new IntersectionObserver(
      ([e]) => (e?.isIntersecting ? video.play().catch(() => {}) : video.pause()),
      { threshold: 0.3 },
    )
    playIo.observe(video)
  }

  return () => {
    visible = false
    cancelAnimationFrame(raf)
    wide.removeEventListener('change', pick)
    ro.disconnect()
    roomIo.disconnect()
    playIo?.disconnect()
    video.removeEventListener('loadeddata', layout)
    video.removeEventListener('seeked', paint)
  }
}
