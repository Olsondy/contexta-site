import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { mountFilmRoom } from './film-room'

const HOOK_END = 17.7
const CLAIM_TEXT = '把单词放回语境里。'
const CLAIM_CHARS = [...CLAIM_TEXT].map((char, index) => ({ id: `${index}-${char}`, char }))

const fmt = (sec: number) => {
  const s = Math.max(0, Math.floor(sec || 0))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function Film() {
  const heroRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const monolithRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const scrubRef = useRef<HTMLDivElement>(null)

  const fullModeRef = useRef(false)
  const pausedByUserRef = useRef(false)

  const [fullMode, setFullMode] = useState(false)
  const [ended, setEnded] = useState(false)
  const [paused, setPaused] = useState(false)
  const [pct, setPct] = useState(0)
  const [timeText, setTimeText] = useState('00:00 / 00:18')
  const [filmTone, setFilmTone] = useState<'light' | 'dark'>('light')

  const syncUI = useCallback(() => {
    const v = videoRef.current
    if (!v) return
    const dur = fullModeRef.current ? v.duration || 60 : HOOK_END
    const cur = v.currentTime || 0
    const nextPct = Math.min(100, (cur / dur) * 100)
    setPct(nextPct)
    setTimeText(`${fmt(cur)} / ${fmt(Math.round(dur))}`)
    setFilmTone(cur >= 43.5 && cur <= 49.8 ? 'dark' : 'light')
  }, [])

  useEffect(() => {
    const hero = heroRef.current
    const stage = stageRef.current
    const monolith = monolithRef.current
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!hero || !stage || !monolith || !video || !canvas) return

    const onPlay = () => {
      setPaused(false)
      setEnded(false)
    }
    const onPause = () => setPaused(true)
    const onTimeUpdate = () => {
      if (!fullModeRef.current && video.currentTime >= HOOK_END) {
        video.currentTime = 0
      }
      syncUI()
    }
    const onEnded = () => {
      if (fullModeRef.current) setEnded(true)
    }
    const onLoadedMetadata = () => syncUI()

    video.addEventListener('play', onPlay)
    video.addEventListener('pause', onPause)
    video.addEventListener('timeupdate', onTimeUpdate)
    video.addEventListener('ended', onEnded)
    video.addEventListener('loadedmetadata', onLoadedMetadata)

    const unmountRoom = mountFilmRoom({
      hero,
      stage,
      monolith,
      video,
      canvas,
      isPausedByUser: () => pausedByUserRef.current,
    })

    setPaused(video.paused)

    return () => {
      unmountRoom()
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', onPause)
      video.removeEventListener('timeupdate', onTimeUpdate)
      video.removeEventListener('ended', onEnded)
      video.removeEventListener('loadedmetadata', onLoadedMetadata)
    }
  }, [syncUI])

  const onSoundToggle = () => {
    const v = videoRef.current
    if (!v) return
    pausedByUserRef.current = false
    if (!fullModeRef.current) {
      fullModeRef.current = true
      setFullMode(true)
      setEnded(false)
      v.currentTime = 0
      v.muted = false
      v.loop = false
      v.play().catch(() => {})
    } else if (v.ended) {
      setEnded(false)
      v.currentTime = 0
      v.play().catch(() => {})
    } else {
      fullModeRef.current = false
      setFullMode(false)
      setEnded(false)
      v.muted = true
      v.loop = true
      v.currentTime = 0
      v.play().catch(() => {})
    }
    syncUI()
  }

  const onPauseToggle = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      pausedByUserRef.current = false
      v.play().catch(() => {})
    } else {
      pausedByUserRef.current = true
      v.pause()
    }
  }

  const seekByRatio = (ratio: number) => {
    const v = videoRef.current
    if (!v) return
    const k = Math.max(0, Math.min(1, ratio))
    const dur = fullModeRef.current ? v.duration || 60 : HOOK_END
    v.currentTime = k * dur
    syncUI()
  }

  const onScrubClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = scrubRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    if (!r.width) return
    seekByRatio((e.clientX - r.left) / r.width)
  }

  const onScrubKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const v = videoRef.current
    if (!v) return
    const dur = fullModeRef.current ? v.duration || 60 : HOOK_END
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      seekByRatio((v.currentTime - 2) / dur)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      seekByRatio((v.currentTime + 2) / dur)
    }
  }

  const soundLabel = !fullMode ? '开启声音，看完整 60s' : ended ? '重播完整 60s' : '返回静音预览'

  return (
    <section
      className="cinema-hero"
      id="cinemaHero"
      ref={heroRef}
      data-film-tone={filmTone}
      aria-label="产品宣传片"
    >
      <div className="cinema-stage" id="cinemaStage" ref={stageRef}>
        <canvas className="room-canvas" ref={canvasRef} />

        <div className="stage-wrap">
          <div className={fullMode ? 'monolith full-cinema' : 'monolith'} ref={monolithRef}>
            <video
              ref={videoRef}
              muted
              playsInline
              loop
              preload="metadata"
              aria-label="Contexta 宣传短片"
            />

            <div className="video-hud">
              <button type="button" className="sound-cta" onClick={onSoundToggle}>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
                <span>{soundLabel}</span>
              </button>

              <div className="hud-right-group">
                <span className="hud-chip">{timeText}</span>
                <button
                  type="button"
                  className="mini-ctrl"
                  aria-label={paused ? '继续播放' : '暂停播放'}
                  title="暂停/播放"
                  onClick={onPauseToggle}
                >
                  {paused ? (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                  ) : (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div
              className="film-scrub"
              ref={scrubRef}
              role="slider"
              tabIndex={0}
              aria-label="视频进度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pct)}
              onClick={onScrubClick}
              onKeyDown={onScrubKeyDown}
            >
              <div className="film-scrub-fill" style={{ width: `${pct.toFixed(2)}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="hero-foot-bar">
        <div className="hero-foot">
          <h1 className="hero-claim" aria-label={CLAIM_TEXT}>
            <span className="split-line" aria-hidden="true">
              {CLAIM_CHARS.map(({ id, char }) => (
                <span key={id} className="split-char">
                  {char}
                </span>
              ))}
            </span>
          </h1>
          <a className="hero-jump" href="#try">
            试一题 ↓
          </a>
        </div>
      </div>
    </section>
  )
}
