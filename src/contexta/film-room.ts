// Cinema hero media & ambient room canvas controller.
// Selects a single cut via PROMO.wideQuery, paints the frame's outer edges onto a blurred room
// canvas, pauses video and stops canvas rAF off-screen, and applies subtle scroll-driven scaling.
import { PROMO } from '../content/site'
import { prefersReducedMotion } from '../shared/motion'

const EDGE = 16 // source pixels averaged for each outer strip

export type FilmRoomElements = {
  hero: HTMLElement
  stage: HTMLElement
  monolith: HTMLElement
  video: HTMLVideoElement
  canvas: HTMLCanvasElement
  isPausedByUser: () => boolean
}

export function mountFilmRoom({
  hero,
  stage,
  monolith,
  video,
  canvas,
  isPausedByUser,
}: FilmRoomElements) {
  const reduced = prefersReducedMotion()
  const ctx = canvas.getContext('2d')

  // React does not serialize `muted`; set it before any play() so autoplay is allowed.
  video.muted = true
  video.defaultMuted = true

  // Select cut using PROMO.wideQuery (matches CSS aspect-ratio media query); downloads one version.
  const wideMedia = matchMedia(PROMO.wideQuery)
  const selectCut = () => {
    const cut = wideMedia.matches ? PROMO.wide : PROMO.tall
    if (video.getAttribute('src') === cut.src) return
    const wasPlaying = !video.paused
    const prevTime = video.currentTime || 0
    video.poster = cut.poster
    video.src = cut.src
    if (prevTime > 0) {
      video.addEventListener(
        'loadedmetadata',
        () => {
          video.currentTime = Math.min(prevTime, video.duration || prevTime)
        },
        { once: true },
      )
    }
    if (!reduced && !isPausedByUser() && (wasPlaying || video.readyState === 0)) {
      video.play().catch(() => {})
    }
  }
  selectCut()
  wideMedia.addEventListener('change', selectCut)

  let canvasAvailable = Boolean(ctx) && !reduced
  let heroVisible = true
  let roomGeom: { W: number; H: number; x: number; y: number; w: number; h: number } | null = null
  let roomRaf = 0

  const paintRoom = () => {
    if (!ctx || !canvasAvailable || !heroVisible || !roomGeom || video.readyState < 2) return
    const vw = video.videoWidth
    const vh = video.videoHeight
    if (!vw || !vh) return
    const { W, H, x, y, w, h } = roomGeom
    const r = x + w
    const b = y + h
    const e = Math.min(EDGE, vw, vh)
    try {
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(video, 0, 0, vw, vh, x, y, w, h)
      if (x > 0) ctx.drawImage(video, 0, 0, e, vh, 0, y, x, h)
      if (W > r) ctx.drawImage(video, vw - e, 0, e, vh, r, y, W - r, h)
      if (y > 0) ctx.drawImage(video, 0, 0, vw, e, x, 0, w, y)
      if (H > b) ctx.drawImage(video, 0, vh - e, vw, e, x, b, w, H - b)
      if (x > 0 && y > 0) ctx.drawImage(video, 0, 0, e, e, 0, 0, x, y)
      if (W > r && y > 0) ctx.drawImage(video, vw - e, 0, e, e, r, 0, W - r, y)
      if (x > 0 && H > b) ctx.drawImage(video, 0, vh - e, e, e, 0, b, x, H - b)
      if (W > r && H > b) ctx.drawImage(video, vw - e, vh - e, e, e, r, b, W - r, H - b)
    } catch {
      canvasAvailable = false
      canvas.style.display = 'none'
    }
  }

  const layoutRoom = () => {
    if (!canvasAvailable) return
    const s = stage.getBoundingClientRect()
    const v = video.getBoundingClientRect()
    if (!s.width || !s.height) return
    const W = 48
    const H = Math.max(2, Math.round((W * s.height) / s.width))
    const k = W / s.width
    canvas.width = W
    canvas.height = H
    roomGeom = {
      W,
      H,
      x: (v.left - s.left) * k,
      y: (v.top - s.top) * k,
      w: v.width * k,
      h: v.height * k,
    }
    paintRoom()
  }

  const roomLoop = () => {
    if (!heroVisible || !canvasAvailable) return
    if (!video.paused) paintRoom()
    roomRaf = requestAnimationFrame(roomLoop)
  }

  const ro = new ResizeObserver(layoutRoom)
  ro.observe(stage)
  video.addEventListener('loadeddata', layoutRoom)
  video.addEventListener('seeked', paintRoom)

  const io = new IntersectionObserver(
    ([entry]) => {
      heroVisible = Boolean(entry?.isIntersecting)
      if (heroVisible) {
        layoutRoom()
        if (!reduced && video.paused && !isPausedByUser() && !video.ended) {
          video.play().catch(() => {})
        }
        if (canvasAvailable) {
          cancelAnimationFrame(roomRaf)
          roomRaf = requestAnimationFrame(roomLoop)
        }
      } else {
        cancelAnimationFrame(roomRaf)
        if (!video.paused) video.pause()
      }
    },
    { threshold: 0.15 },
  )
  io.observe(hero)

  if (reduced) {
    video.pause()
    video.controls = true
  }

  // Scroll-driven subtle scale & corner radius shift on the hero video container
  let scaleTicking = false
  let scaleRaf = 0
  const updateHeroScale = () => {
    scaleTicking = false
    if (!heroVisible) return
    const rect = hero.getBoundingClientRect()
    const p = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)))
    const scale = 1 - p * 0.065
    const radius = 16 + p * 10
    monolith.style.transform = `scale(${scale.toFixed(4)})`
    monolith.style.borderRadius = `${radius.toFixed(1)}px`
  }
  const onScroll = () => {
    if (!scaleTicking && heroVisible) {
      scaleTicking = true
      scaleRaf = requestAnimationFrame(updateHeroScale)
    }
  }
  if (!reduced) {
    addEventListener('scroll', onScroll, { passive: true })
  }

  return () => {
    heroVisible = false
    cancelAnimationFrame(roomRaf)
    cancelAnimationFrame(scaleRaf)
    wideMedia.removeEventListener('change', selectCut)
    ro.disconnect()
    io.disconnect()
    video.removeEventListener('loadeddata', layoutRoom)
    video.removeEventListener('seeked', paintRoom)
    if (!reduced) {
      removeEventListener('scroll', onScroll)
      monolith.style.transform = ''
      monolith.style.borderRadius = ''
    }
  }
}
