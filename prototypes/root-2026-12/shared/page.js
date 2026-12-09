// Shared shell behaviour: theme toggle with a circular reveal, nav state.
;(() => {
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const top = document.querySelector('[data-top]')
  const onScroll = () => top?.classList.toggle('scrolled', scrollY > 24)
  addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  const apply = (theme) => {
    root.dataset.theme = theme
    try { localStorage.setItem('ctxa-theme', theme) } catch {}
    dispatchEvent(new CustomEvent('themechange', { detail: theme }))
  }
  document.querySelector('[data-theme-toggle]')?.addEventListener('click', (e) => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
    if (!document.startViewTransition || reduced) return apply(next)
    const x = e.clientX || innerWidth - 40
    const y = e.clientY || 34
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    document.startViewTransition(() => apply(next)).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
  })
})()
