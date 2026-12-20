import { Fragment, useEffect, useRef, useState } from 'react'
import loomMark from '../assets/edition-loom-mark.webp'
import cardLight from '../assets/screens/01-card.jpg'
import cardDark from '../assets/screens/01-card-dark.jpg'
import questionLight from '../assets/screens/02-question.jpg'
import questionDark from '../assets/screens/02-question-dark.jpg'
import answeredLight from '../assets/screens/04-answered.jpg'
import answeredDark from '../assets/screens/04-answered-dark.jpg'
import { CopyName } from './CopyName'
import { LOOM_STEPS } from './content'
import { mountHeroMotion } from './motion'

const HEADLINE = ['在真句子里练词，', '每题都有人把关。'] as const

const HEADLINE_CHARS = HEADLINE.map((line) =>
  [...line].map((char, index) => ({ id: `${index}-${char}`, char })),
)

const splitChars = (line: number) =>
  (HEADLINE_CHARS[line] ?? []).map(({ id, char }) => (
    <span key={id} className="split-char">
      {char}
    </span>
  ))

const SCREENS = [
  { label: '词卡', light: cardLight, dark: cardDark, alt: '语境助手词卡界面' },
  { label: '题组', light: questionLight, dark: questionDark, alt: '语境助手语境题组界面' },
  { label: '辨析', light: answeredLight, dark: answeredDark, alt: '语境助手作答反馈与辨析界面' },
] as const

export function Hero() {
  const rootRef = useRef<HTMLElement>(null)
  const [screen, setScreen] = useState(0)
  const [step, setStep] = useState(0)
  const [dark, setDark] = useState(false)

  useEffect(() => {
    const sync = () => setDark(document.documentElement.dataset.theme === 'dark')
    sync()
    addEventListener('themechange', sync)
    return () => removeEventListener('themechange', sync)
  }, [])

  useEffect(() => {
    if (rootRef.current) return mountHeroMotion(rootRef.current)
  }, [])

  const shot = SCREENS[screen] ?? SCREENS[0]

  return (
    <section className="home-hero" ref={rootRef} aria-labelledby="home-title" data-step={step}>
      <canvas className="home-hero-canvas" inert />
      <h1 className="home-headline" id="home-title" aria-label={HEADLINE.join('')}>
        <span className="split-line" aria-hidden="true">
          {splitChars(0)}
        </span>
        <em className="split-line" aria-hidden="true">
          {splitChars(1)}
        </em>
      </h1>
      <div className="home-hero-stage">
        <aside className="home-loom-cluster" aria-label="Edition Loom">
          <div className="home-loom-brand">
            <img src={loomMark} alt="" />
            <strong>Edition Loom</strong>
          </div>
          <div className="home-loom-strip">
            {LOOM_STEPS.map(({ title }, index) => (
              <Fragment key={title}>
                {index > 0 && <span aria-hidden="true">→</span>}
                <button
                  type="button"
                  className="home-loom-chip"
                  aria-pressed={step === index}
                  onMouseEnter={() => setStep(index)}
                  onClick={() => setStep(index)}
                >
                  {title}
                </button>
              </Fragment>
            ))}
          </div>
          <a className="home-text-route" href="/studio/">
            了解 Edition Loom ↗
          </a>
        </aside>
        <a className="home-loom-pill" href="/studio/">
          <img src={loomMark} alt="" />
          <strong>Edition Loom</strong>
          <span>起草 · 审核 · 发布 ↗</span>
        </a>

        <div className="home-focal-core">
          <div className="home-device" data-screen={screen}>
            <img src={dark ? shot.dark : shot.light} alt={shot.alt} />
          </div>
          <fieldset className="home-seg-switch" aria-label="切换实机画面">
            {SCREENS.map((item, index) => (
              <button
                type="button"
                key={item.label}
                aria-pressed={index === screen}
                onClick={() => setScreen(index)}
              >
                {item.label}
              </button>
            ))}
          </fieldset>
        </div>

        <div className="home-learner-wing">
          <h2>Contexta｜语境助手</h2>
          <p>
            一词一语境，
            <br />
            5–10 分钟完成选词、作答与易混辨析。
          </p>
          <div className="home-hero-cta">
            <CopyName />
            <a className="home-text-route" href="/learn/">
              了解语境助手 →
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
