// Contexta page motion layer: Lenis damped scroll (wheel/trackpad only) + GSAP ScrollTrigger.
// Skipped during SSR and under prefers-reduced-motion; every observer, listener, tween, and Lenis
// instance is torn down cleanly on unmount.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { prefersReducedMotion } from '../shared/motion'

const EASE = 'expo.out'

export function mountContextaMotion() {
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
    // Lenis reads CSS scroll-margin-top on the target element natively; keep offset at 0.
    lenis.scrollTo(target, {
      offset: 0,
      duration: 1.4,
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

    // 3. Hero entrance & stage fade on scroll
    const claimChars = document.querySelectorAll('.hero-claim .split-char')
    gsap
      .timeline({ defaults: { ease: EASE } })
      .from('.stage-wrap', {
        opacity: 0,
        scale: 0.97,
        duration: 1.3,
        clearProps: 'opacity,transform',
      })
      .from(
        claimChars,
        { yPercent: 110, duration: 1.1, stagger: 0.045, clearProps: 'transform' },
        0.35,
      )
      .from(
        '.hero-jump',
        { opacity: 0, y: 10, duration: 0.8, clearProps: 'opacity,transform' },
        0.8,
      )

    const cinemaStage = document.getElementById('cinemaStage')
    if (cinemaStage) {
      gsap.to(cinemaStage, {
        opacity: 0.35,
        ease: 'none',
        scrollTrigger: {
          trigger: '#cinemaHero',
          start: 'center top',
          end: 'bottom top',
          scrub: true,
        },
      })
    }

    // 4. Section headings: masked line rise on entry
    document.querySelectorAll('.band h2').forEach((h2) => {
      const lines = h2.querySelectorAll('.split-inner')
      if (!lines.length) return
      gsap.from(lines, {
        yPercent: 110,
        duration: 1.1,
        ease: EASE,
        stagger: 0.09,
        clearProps: 'transform',
        scrollTrigger: { trigger: h2, start: 'top 86%', once: true },
      })
    })

    // 5. Try one: toolbar + options cascade in; feedback & senses drawer unfold
    gsap.from(['.quiz-bar', '#qPassage', '#qPromptEn', '#optList'], {
      y: 26,
      opacity: 0,
      duration: 0.9,
      ease: EASE,
      stagger: 0.08,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '#quizShell', start: 'top 82%', once: true },
    })

    const quizShell = document.getElementById('quizShell')
    if (quizShell) {
      const quizMo = new MutationObserver(() => {
        if (quizShell.dataset.answered !== 'true') return
        gsap.from('#explainBox > *', {
          y: 14,
          opacity: 0,
          duration: 0.6,
          ease: EASE,
          stagger: 0.06,
          clearProps: 'opacity,transform',
        })
        gsap.from('#optList .opt-item', {
          x: -10,
          duration: 0.5,
          ease: EASE,
          stagger: 0.04,
          clearProps: 'transform',
        })
      })
      quizMo.observe(quizShell, { attributes: true, attributeFilter: ['data-answered'] })
      observers.push(quizMo)
    }

    const sensesPanel = document.getElementById('moreSensesPanel')
    if (sensesPanel) {
      const sensesMo = new MutationObserver(() => {
        if (sensesPanel.hidden) return
        gsap.from(sensesPanel, {
          height: 0,
          opacity: 0,
          duration: 0.55,
          ease: EASE,
          clearProps: 'height,opacity',
        })
        gsap.from(sensesPanel.querySelectorAll('li'), {
          y: 16,
          opacity: 0,
          duration: 0.6,
          ease: EASE,
          stagger: 0.05,
          delay: 0.08,
          clearProps: 'opacity,transform',
        })
      })
      sensesMo.observe(sensesPanel, { attributes: true, attributeFilter: ['hidden'] })
      observers.push(sensesMo)
    }

    // 6. Loop: phone grows on scroll, active-step rail glides, screens settle when switched
    gsap.fromTo(
      '.phone-bezel',
      { scale: 0.86, opacity: 0.4, y: 40 },
      {
        scale: 1,
        opacity: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.phone-stage', start: 'top 95%', end: 'top 40%', scrub: 0.6 },
      },
    )

    gsap.from('#stepList .loop-step', {
      y: 24,
      opacity: 0,
      duration: 0.8,
      ease: EASE,
      stagger: 0.07,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '#stepList', start: 'top 84%', once: true },
    })

    const stepListEl = document.getElementById('stepList')
    const indicator = stepListEl?.querySelector<HTMLElement>('.step-indicator')
    if (stepListEl && indicator) {
      const moveIndicator = (instant: boolean) => {
        const active = stepListEl.querySelector<HTMLElement>('.loop-step[aria-selected="true"]')
        if (!active) return
        gsap.to(indicator, {
          y: active.offsetTop,
          height: active.offsetHeight,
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

      const loopEl = document.getElementById('loop')
      const phoneScreen = document.getElementById('phoneScreen')
      if (loopEl && phoneScreen) {
        const loopMo = new MutationObserver((records) => {
          moveIndicator(false)
          for (const r of records) {
            const el = r.target
            if (
              el instanceof HTMLElement &&
              r.attributeName === 'class' &&
              el.classList.contains('active') &&
              el.parentElement === phoneScreen
            ) {
              gsap.fromTo(
                el,
                { scale: 1.035, yPercent: 1.5 },
                { scale: 1, yPercent: 0, duration: 0.75, ease: EASE, clearProps: 'transform' },
              )
            }
          }
        })
        loopMo.observe(loopEl, {
          attributes: true,
          subtree: true,
          attributeFilter: ['class', 'aria-selected'],
        })
        observers.push(loopMo)
      }
    }

    // 7. Editorial review rows and entry columns cascade in
    gsap.from('.proof-row', {
      y: 28,
      opacity: 0,
      duration: 0.9,
      ease: EASE,
      stagger: 0.1,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '.proof-list', start: 'top 85%', once: true },
    })

    gsap.from('.entry-col', {
      y: 30,
      opacity: 0,
      duration: 0.9,
      ease: EASE,
      stagger: 0.12,
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: '.entry-grid', start: 'top 88%', once: true },
    })

    // 8. Callback line: words brighten with scroll, then target word turns green with underline
    const quote = document.querySelector<HTMLElement>('.callback-quote')
    if (quote) {
      const words = quote.querySelectorAll<HTMLElement>('.cw')
      gsap.fromTo(
        words,
        { opacity: 0.12 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.12,
          scrollTrigger: {
            trigger: quote,
            start: 'top 85%',
            end: 'top 40%',
            scrub: 0.4,
            onLeave: () => quote.classList.add('recognized'),
            onEnterBack: () => quote.classList.remove('recognized'),
          },
        },
      )
      gsap.from('.callback-sub', {
        y: 16,
        opacity: 0,
        duration: 0.9,
        ease: EASE,
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger: quote, start: 'top 40%', once: true },
      })
    }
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
    document.querySelector('.callback-quote')?.classList.remove('recognized')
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
