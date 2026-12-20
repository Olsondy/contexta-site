// Home (/) page motion layer: Lenis damped scroll (wheel/trackpad only) + GSAP ScrollTrigger.
// The hero canvas lives in ./motion.ts. Skipped during SSR and under prefers-reduced-motion;
// every observer, listener, tween, and Lenis instance is torn down cleanly on unmount.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { prefersReducedMotion } from '../shared/motion'

const EASE = 'expo.out'

export function mountHomeMotion() {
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

    // 3. Hero entrance: headline chars rise, Loom steps slide in from the left, the device
    //    settles in the middle, the learner wing slides in from the right.
    const visibleKids = (selector: string) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
        (el) => el.offsetParent !== null,
      )
    gsap
      .timeline({ defaults: { ease: EASE } })
      .from('.home-headline .split-char', {
        yPercent: 110,
        duration: 1.05,
        stagger: 0.035,
        clearProps: 'transform',
      })
      .from(
        '.home-device',
        { opacity: 0, y: 48, scale: 0.92, duration: 1.3, clearProps: 'opacity,transform' },
        0.25,
      )
      .from(
        visibleKids(
          '.home-loom-brand, .home-loom-strip > *, .home-loom-cluster > .home-text-route',
        ),
        { opacity: 0, x: -22, duration: 0.9, stagger: 0.07, clearProps: 'opacity,transform' },
        0.55,
      )
      .from(
        visibleKids('.home-learner-wing > h2, .home-learner-wing > p, .home-hero-cta > *'),
        { opacity: 0, x: 22, duration: 0.9, stagger: 0.08, clearProps: 'opacity,transform' },
        0.62,
      )
      .from(
        visibleKids('.home-loom-pill, .home-seg-switch'),
        { opacity: 0, y: 12, duration: 0.8, stagger: 0.08, clearProps: 'opacity,transform' },
        0.75,
      )

    // Hero recedes as it scrolls away: stage drifts up, canvas fades.
    gsap.to('.home-hero-stage', {
      y: -60,
      ease: 'none',
      scrollTrigger: { trigger: '.home-hero', start: 'top top', end: 'bottom top', scrub: true },
    })
    gsap.to('.home-hero-canvas', {
      opacity: 0.25,
      ease: 'none',
      scrollTrigger: { trigger: '.home-hero', start: 'center top', end: 'bottom top', scrub: true },
    })

    // Device screen settles each time the segmented switch changes it.
    const device = document.querySelector<HTMLElement>('.home-device')
    if (device) {
      const deviceMo = new MutationObserver(() => {
        const img = device.querySelector('img')
        if (!img) return
        gsap.fromTo(
          img,
          { opacity: 0.35, scale: 1.04, yPercent: 1.5 },
          {
            opacity: 1,
            scale: 1,
            yPercent: 0,
            duration: 0.7,
            ease: EASE,
            clearProps: 'opacity,transform',
          },
        )
      })
      deviceMo.observe(device, { attributes: true, attributeFilter: ['data-screen'] })
      observers.push(deviceMo)
    }

    // 4. Section headings: masked line rise on entry
    document.querySelectorAll('.home-section-title, .home-closing-primary h2').forEach((h2) => {
      const lines = h2.querySelectorAll('.split-inner')
      if (!lines.length) return
      gsap.from(lines, {
        yPercent: 110,
        duration: 1.1,
        ease: EASE,
        stagger: 0.09,
        clearProps: 'transform',
        scrollTrigger: { trigger: h2, start: 'top 88%', once: true },
      })
    })

    // 5. Try one: card rises, its parts cascade, the target word lights up; feedback unfolds.
    const quiz = document.querySelector<HTMLElement>('.home-quiz')
    if (quiz) {
      gsap
        .timeline({
          defaults: { ease: EASE },
          scrollTrigger: { trigger: quiz, start: 'top 84%', once: true },
          onComplete: () => quiz.classList.add('lit'),
        })
        .from(quiz, { opacity: 0, y: 40, duration: 1, clearProps: 'opacity,transform' })
        .from(
          visibleKids(
            '.home-quiz-top, .home-quiz-sentence, .home-quiz-prompt, .home-quiz-options > *',
          ),
          { opacity: 0, y: 18, duration: 0.8, stagger: 0.06, clearProps: 'opacity,transform' },
          0.2,
        )
      gsap.from('.home-trial-route', {
        opacity: 0,
        x: 16,
        duration: 0.9,
        ease: EASE,
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger: '.home-trial-grid', start: 'top 86%', once: true },
      })

      const feedback = quiz.querySelector<HTMLElement>('.home-quiz-feedback')
      if (feedback) {
        const feedbackMo = new MutationObserver(() => {
          const box = feedback.querySelector('.home-quiz-explain')
          if (!box) return
          gsap.fromTo(
            box,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.6, ease: EASE, clearProps: 'opacity,transform' },
          )
          gsap.fromTo(
            quiz.querySelectorAll('.home-quiz-option[data-result]'),
            { x: -8 },
            { x: 0, duration: 0.5, ease: EASE, clearProps: 'transform' },
          )
        })
        feedbackMo.observe(feedback, { childList: true, subtree: true, characterData: true })
        observers.push(feedbackMo)
      }
    }

    // 6. Edition Loom overview: ring widens with scroll, rail draws, steps land in order.
    const overview = document.querySelector<HTMLElement>('.home-loom-overview')
    if (overview) {
      gsap.fromTo(
        overview,
        { '--ring': 0.82 },
        {
          '--ring': 1.06,
          ease: 'none',
          scrollTrigger: { trigger: overview, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        },
      )
      gsap.from(['.home-section-brand', '.home-loom-description', '.home-loom-route'], {
        opacity: 0,
        y: 22,
        duration: 0.9,
        ease: EASE,
        stagger: 0.09,
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger: overview, start: 'top 78%', once: true },
      })
      const track = overview.querySelector<HTMLElement>('.home-loom-track')
      if (track) {
        gsap
          .timeline({ scrollTrigger: { trigger: track, start: 'top 88%', once: true } })
          .fromTo(track, { '--rail': 0 }, { '--rail': 1, duration: 1.4, ease: 'power2.inOut' })
          .from(
            track.querySelectorAll('li'),
            {
              opacity: 0,
              y: 22,
              duration: 0.8,
              ease: EASE,
              stagger: 0.38,
              clearProps: 'opacity,transform',
            },
            0.05,
          )
      }
    }

    // 7. Closing entries cascade in
    gsap.from(['.home-closing-primary', '.home-closing-secondary'], {
      opacity: 0,
      y: 30,
      duration: 0.9,
      ease: EASE,
      stagger: 0.12,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '.home-closing-grid', start: 'top 88%', once: true },
    })
  })

  const onLoadRefresh = () => ScrollTrigger.refresh()
  window.addEventListener('load', onLoadRefresh)
  document.fonts?.ready.then(() => {
    if (alive) ScrollTrigger.refresh()
  })

  return () => {
    alive = false
    document.documentElement.classList.remove('motion-on')
    document.querySelector('.home-quiz')?.classList.remove('lit')
    for (const observer of observers) observer.disconnect()
    document.removeEventListener('click', onAnchorClick)
    window.removeEventListener('load', onLoadRefresh)
    gsap.ticker.remove(onTick)
    ctx.revert()
    lenis.destroy()
  }
}
