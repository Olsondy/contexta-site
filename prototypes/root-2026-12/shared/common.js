// Shared behaviour for the root-domain direction prototypes.
;(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.documentElement.toggleAttribute('data-reduced', reduced)

  // Scroll reveal
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))),
    { threshold: 0.18 },
  )
  document.querySelectorAll('[data-reveal]').forEach((el) => (reduced ? el.classList.add('in') : io.observe(el)))

  // Copy the mini program name
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const toast = btn.closest('[data-entry]')?.querySelector('[data-toast]')
      let ok = false
      try {
        await navigator.clipboard.writeText(btn.dataset.copy)
        ok = true
      } catch {}
      if (toast) {
        toast.textContent = ok ? '已复制，去微信搜索' : `复制失败，请手动搜索「${btn.dataset.copy}」`
        clearTimeout(toast._t)
        toast._t = setTimeout(() => (toast.textContent = ''), 2600)
      }
    })
  })

  // Promo video: muted autoplay while visible, sound toggle, and a room that carries the frame's edges outward.
  const PROMO_SRC = '../../promo/v5/out/v5-film-60s-vertical-draft.mp4'
  document.querySelectorAll('[data-promo]').forEach((wrap) => {
    const video = wrap.querySelector('video')
    const section = wrap.closest('[data-promo-section]')
    video.src = PROMO_SRC
    const sound = wrap.querySelector('[data-promo-sound]')
    sound?.addEventListener('click', () => {
      video.muted = !video.muted
      if (!video.muted) video.play().catch(() => {})
      sound.setAttribute('aria-pressed', String(!video.muted))
      sound.setAttribute('aria-label', video.muted ? '打开声音' : '关闭声音')
    })

    const room = section?.querySelector('[data-promo-room]')
    const ctx = room?.getContext('2d')
    let g = null, lastTone = 0, visible = false
    const layout = () => {
      const s = section.getBoundingClientRect(), v = video.getBoundingClientRect()
      const W = 48, H = Math.max(2, Math.round((W * s.height) / s.width)), k = W / s.width
      room.width = W; room.height = H
      g = { W, H, x: (v.left - s.left) * k, y: (v.top - s.top) * k, w: v.width * k, h: v.height * k }
      paint()
    }
    // Draw the frame where the video sits, then stretch its outer strips to the room's edges.
    const paint = () => {
      if (!g || video.readyState < 2) return
      const { W, H, x, y, w, h } = g, vw = video.videoWidth, vh = video.videoHeight, e = 16
      const r = x + w, b = y + h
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
      if (now - lastTone > 300) {
        lastTone = now
        try {
          const [R, G, B] = ctx.getImageData(Math.floor(r) - 1, Math.floor(b) - 3, 1, 1).data
          wrap.dataset.tone = 0.2126 * R + 0.7152 * G + 0.0722 * B < 110 ? 'dark' : 'light'
        } catch {}
      }
    }
    if (room) {
      new ResizeObserver(layout).observe(section)
      video.addEventListener('loadeddata', layout)
      video.addEventListener('seeked', paint)
      const tick = () => { if (!visible) return; if (!video.paused) paint(); requestAnimationFrame(tick) }
      new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) { layout(); requestAnimationFrame(tick) } }).observe(section)
    }

    if (reduced) {
      video.removeAttribute('autoplay')
      video.controls = true
      return
    }
    new IntersectionObserver(([e]) => (e.isIntersecting ? video.play().catch(() => {}) : video.pause()), { threshold: 0.3 }).observe(video)
  })

  // Quiz: one question, options reveal their own explanation after answering
  document.querySelectorAll('[data-quiz]').forEach((quiz) => {
    const options = [...quiz.querySelectorAll('[data-opt]')]
    const explain = quiz.querySelector('[data-quiz-explain]')
    const reset = quiz.querySelector('[data-quiz-reset]')
    const assist = quiz.querySelector('[data-quiz-assist]')
    options.forEach((opt) =>
      opt.addEventListener('click', () => {
        if (quiz.dataset.state === 'answered') return
        const correct = opt.hasAttribute('data-correct')
        quiz.dataset.state = 'answered'
        quiz.dataset.result = correct ? 'correct' : 'wrong'
        options.forEach((o) => {
          o.dataset.result = o.hasAttribute('data-correct') ? 'correct' : o === opt ? 'wrong' : 'other'
          o.setAttribute('aria-disabled', 'true')
        })
        if (explain) explain.hidden = false
        quiz.dispatchEvent(new CustomEvent('quiz:answer', { bubbles: true, detail: { correct } }))
      }),
    )
    reset?.addEventListener('click', () => {
      delete quiz.dataset.state
      delete quiz.dataset.result
      options.forEach((o) => {
        delete o.dataset.result
        o.removeAttribute('aria-disabled')
      })
      if (explain) explain.hidden = true
      quiz.dispatchEvent(new CustomEvent('quiz:reset', { bubbles: true }))
      options[0]?.focus()
    })
    assist?.addEventListener('click', () => {
      const on = assist.getAttribute('aria-pressed') !== 'true'
      assist.setAttribute('aria-pressed', String(on))
      quiz.toggleAttribute('data-assist', on)
    })
  })
})()
