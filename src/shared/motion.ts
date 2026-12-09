export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Run `frame` every animation frame while `target` is on screen. Returns a cleanup. */
export function whileVisible(
  target: Element,
  frame: (dt: number, now: number) => void,
  options?: IntersectionObserverInit,
) {
  let on = false
  let prev = 0
  let raf = 0
  const loop = (now: number) => {
    if (!on) return
    frame(Math.min(0.05, (now - prev) / 1000 || 0.016), now)
    prev = now
    raf = requestAnimationFrame(loop)
  }
  const io = new IntersectionObserver(([entry]) => {
    const was = on
    on = !!entry?.isIntersecting
    if (on && !was) {
      prev = performance.now()
      raf = requestAnimationFrame(loop)
    }
  }, options)
  io.observe(target)
  return () => {
    on = false
    cancelAnimationFrame(raf)
    io.disconnect()
  }
}
