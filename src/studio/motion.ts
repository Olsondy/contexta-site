// Edition Loom (/studio/) motion layer: Lenis damped scroll + GSAP ScrollTrigger.
// Skipped during SSR and under prefers-reduced-motion; torn down cleanly on unmount.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { prefersReducedMotion } from '../shared/motion'

const EASE = 'expo.out'

export function mountStudioMotion() {
  if (typeof window === 'undefined' || prefersReducedMotion()) return () => {}

  gsap.registerPlugin(ScrollTrigger)
  document.documentElement.classList.add('motion-on')

  let alive = true
  const observers: MutationObserver[] = []

  // 1. Damped scroll (wheel / trackpad only; touch keeps native momentum)
  const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, syncTouch: false })
  lenis.on('scroll', ScrollTrigger.update)
  const onTick = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(onTick)
  gsap.ticker.lagSmoothing(0)

  const onAnchorClick = (e: MouseEvent) => {
    const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
    if (!link) return
    const hash = link.getAttribute('href')
    if (!hash || hash === '#') return
    const target = hash === '#top' ? 0 : document.querySelector<HTMLElement>(hash)
    if (target === null) return
    e.preventDefault()
    lenis.scrollTo(target, {
      offset: 0,
      duration: 1.35,
      easing: (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)),
    })
    if (hash !== '#top') history.replaceState(null, '', hash)
  }
  document.addEventListener('click', onAnchorClick)

  let moveIndicatorFn: ((instant: boolean) => void) | null = null

  const ctx = gsap.context(() => {
    // 2. Topbar reading-progress hairline
    const progress = document.querySelector<HTMLElement>('[data-scroll-progress]')
    if (progress) {
      gsap.to(progress, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
      })
    }

    // 3. Hero entrance
    const claimChars = document.querySelectorAll('.hero-claim .split-char')
    gsap
      .timeline({ defaults: { ease: EASE } })
      .from('#workspaceShell', {
        opacity: 0,
        scale: 0.97,
        duration: 1.15,
        clearProps: 'opacity,transform',
      })
      .from(
        claimChars,
        { yPercent: 110, duration: 1.0, stagger: 0.038, clearProps: 'transform' },
        0.3,
      )
      .from(
        '.hero-jump',
        { opacity: 0, y: 10, duration: 0.7, clearProps: 'opacity,transform' },
        0.72,
      )

    // 4. Section headings: masked line rise on entry
    document.querySelectorAll('.band h2').forEach((h2) => {
      const lines = h2.querySelectorAll('.split-inner')
      if (!lines.length) return
      gsap.from(lines, {
        yPercent: 110,
        duration: 1.05,
        ease: EASE,
        stagger: 0.09,
        clearProps: 'transform',
        scrollTrigger: { trigger: h2, start: 'top 86%', once: true },
      })
    })

    // 5. Review desk reveal
    gsap.from(['#reviewQueue', '#reviewSheet'], {
      y: 26,
      opacity: 0,
      duration: 0.88,
      ease: EASE,
      stagger: 0.1,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '#review', start: 'top 78%', once: true },
    })

    // 6. 5-step workflow indicator glide & panel settle
    const stepListEl = document.getElementById('stepList')
    const indicator = stepListEl?.querySelector<HTMLElement>('.step-indicator')
    if (stepListEl && indicator) {
      const moveIndicator = (instant: boolean) => {
        const active = stepListEl.querySelector<HTMLElement>('.loop-step[aria-selected="true"]')
        if (!active) return
        gsap.to(indicator, {
          y: active.offsetTop + 14,
          height: Math.max(24, active.offsetHeight - 28),
          duration: instant ? 0 : 0.48,
          ease: EASE,
        })
      }
      moveIndicatorFn = moveIndicator
      moveIndicator(true)
      gsap.from(indicator, {
        opacity: 0,
        duration: 0.7,
        ease: EASE,
        clearProps: 'opacity',
        scrollTrigger: { trigger: '#stepList', start: 'top 84%', once: true },
      })

      const stepMo = new MutationObserver(() => {
        moveIndicator(false)
        gsap.fromTo(
          '#flowPanel > *',
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, ease: EASE, clearProps: 'opacity,transform' },
        )
      })
      stepMo.observe(stepListEl, {
        attributes: true,
        subtree: true,
        attributeFilter: ['aria-selected'],
      })
      observers.push(stepMo)
    }

    // 7. Boundary & entry cards cascade
    gsap.from('.bound-card', {
      y: 26,
      opacity: 0,
      duration: 0.85,
      ease: EASE,
      stagger: 0.1,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '#bound', start: 'top 82%', once: true },
    })

    gsap.from('.entry-col', {
      y: 26,
      opacity: 0,
      duration: 0.85,
      ease: EASE,
      stagger: 0.12,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '#entry', start: 'top 86%', once: true },
    })
  })

  const onMoveInstant = () => moveIndicatorFn?.(true)
  const onLoadRefresh = () => ScrollTrigger.refresh()
  window.addEventListener('resize', onMoveInstant)
  window.addEventListener('load', onLoadRefresh)
  ScrollTrigger.addEventListener('refresh', onMoveInstant)

  document.fonts?.ready.then(() => {
    if (alive) {
      ScrollTrigger.refresh()
      moveIndicatorFn?.(true)
    }
  })

  return () => {
    alive = false
    document.documentElement.classList.remove('motion-on')
    for (const observer of observers) observer.disconnect()
    document.removeEventListener('click', onAnchorClick)
    window.removeEventListener('resize', onMoveInstant)
    window.removeEventListener('load', onLoadRefresh)
    ScrollTrigger.removeEventListener('refresh', onMoveInstant)
    gsap.ticker.remove(onTick)
    ctx.revert()
    lenis.destroy()
  }
}
