import { useEffect, useRef, useState } from 'react'
import { mountFilm } from './film-room'

export function Film() {
  const ref = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [sound, setSound] = useState(false)
  useEffect(() => (ref.current ? mountFilm(ref.current) : undefined), [])

  const toggleSound = () => {
    const v = video.current
    if (!v) return
    v.muted = !v.muted
    if (!v.muted) v.play().catch(() => {})
    setSound(!v.muted)
  }

  return (
    <section className="film" ref={ref} aria-label="宣传片">
      <canvas className="room" data-promo-room />
      <figure data-promo>
        <video
          ref={video}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Contexta 宣传短片"
        />
        <button
          type="button"
          className="sound"
          aria-label={sound ? '关闭声音' : '打开声音'}
          aria-pressed={sound}
          onClick={toggleSound}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M11 5 6 9H3v6h3l5 4V5Z" />
            <path className="wave" d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />
          </svg>
        </button>
      </figure>
    </section>
  )
}
