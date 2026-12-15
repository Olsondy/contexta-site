import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import shot01Light from '../assets/screens/01-card.jpg'
import shot01Dark from '../assets/screens/01-card-dark.jpg'
import shot02Light from '../assets/screens/02-question.jpg'
import shot02Dark from '../assets/screens/02-question-dark.jpg'
import shot03Light from '../assets/screens/03-assist.jpg'
import shot03Dark from '../assets/screens/03-assist-dark.jpg'
import shot04Light from '../assets/screens/04-answered.jpg'
import shot04Dark from '../assets/screens/04-answered-dark.jpg'
import shot05Light from '../assets/screens/05-today.jpg'
import shot05Dark from '../assets/screens/05-today-dark.jpg'

type StepItem = {
  no: string
  title: string
  desc: string
  caption: string
  light?: string
  dark?: string
  alt?: string
}

const STEPS: StepItem[] = [
  {
    no: '01',
    title: '选词与读语境',
    desc: '按学习用途选好词本，自主选词、跳过或换词；先读词卡里的英文语境与音标。',
    caption: '01 / 05 · 词卡语境',
    light: shot01Light,
    dark: shot01Dark,
    alt: '小程序词卡与语境阅读界面',
  },
  {
    no: '02',
    title: '进入该词语境题组',
    desc: '每个单词对应一组真实语境题，不靠孤立中英互译，直接检验句中辨识力。',
    caption: '02 / 05 · 语境题组',
    light: shot02Light,
    dark: shot02Dark,
    alt: '小程序语境题作答界面',
  },
  {
    no: '03',
    title: '卡住了，开中文辅助',
    desc: '读不懂句段时一键打开整题双语辅助，既不卡死，也不提前泄露答案。',
    caption: '03 / 05 · 中文辅助',
    light: shot03Light,
    dark: shot03Dark,
    alt: '小程序开启中文辅助界面',
  },
  {
    no: '04',
    title: '即时反馈与最强迷惑项辨析',
    desc: '主动作答或直接查看答案后立即给出逐项解析，并把最容易混的选项单独拆开对比。',
    caption: '04 / 05 · 即时反馈与辨析',
    light: shot04Light,
    dark: shot04Dark,
    alt: '小程序即时反馈与解析界面',
  },
  {
    no: '05',
    title: '完整学完与今日记录',
    desc: '完成基础题组计入「完整学完」，词库进度与近 7 天记录一目了然，浅色深色都清晰。',
    caption: '05 / 05 · 今日记录（日 / 夜）',
  },
]

export function Loop() {
  const [step, setStep] = useState(0)
  const [darkTheme, setDarkTheme] = useState(false)
  const [splitPct, setSplitPct] = useState(50)
  const draggingRef = useRef(false)
  const compareRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sync = () => setDarkTheme(document.documentElement.dataset.theme === 'dark')
    sync()
    addEventListener('themechange', sync)
    return () => removeEventListener('themechange', sync)
  }, [])

  const isCompare = step === 4

  const updateSplitFromClientX = (clientX: number) => {
    const el = compareRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    if (!r.width) return
    const next = Math.max(5, Math.min(95, ((clientX - r.left) / r.width) * 100))
    setSplitPct(next)
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    updateSplitFromClientX(e.clientX)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) updateSplitFromClientX(e.clientX)
  }

  const onPointerEnd = () => {
    draggingRef.current = false
  }

  const onCompareKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setSplitPct((v) => Math.max(5, v - 5))
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      setSplitPct((v) => Math.min(95, v + 5))
    }
  }

  return (
    <section className="band" id="loop" aria-labelledby="loop-title">
      <div className="wrap">
        <div className="sec-head">
          <h2 id="loop-title">
            <span className="split-line">
              <span className="split-inner">一次完整的语境练习，</span>
            </span>
            <span className="split-line">
              <span className="split-inner">在小程序里长这样。</span>
            </span>
          </h2>
        </div>

        <div className="loop-grid">
          <div className="step-list" id="stepList" role="tablist" aria-label="五步练习流程">
            <span className="step-indicator" aria-hidden="true" />
            {STEPS.map((item, idx) => (
              <button
                key={item.no}
                type="button"
                className="loop-step"
                role="tab"
                aria-selected={idx === step}
                data-step={idx}
                onClick={() => setStep(idx)}
              >
                <span className="step-no">{item.no}</span>
                <span>
                  <strong className="step-title">{item.title}</strong>
                  <span className="step-desc">{item.desc}</span>
                </span>
                <svg
                  className="step-arrow"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </button>
            ))}
          </div>

          <div className="phone-stage">
            <div className="phone-bezel">
              <div className="phone-screen" id="phoneScreen">
                {STEPS.slice(0, 4).map((item, idx) => (
                  <img
                    key={item.no}
                    className={!isCompare && idx === step ? 'step-shot active' : 'step-shot'}
                    src={darkTheme ? item.dark : item.light}
                    alt={item.alt ?? ''}
                    loading="lazy"
                    decoding="async"
                  />
                ))}

                <div
                  className={isCompare ? 'compare-stage active' : 'compare-stage'}
                  ref={compareRef}
                  role="slider"
                  tabIndex={isCompare ? 0 : -1}
                  aria-label="左右拖动对比日间与夜间今日记录界面"
                  aria-valuemin={5}
                  aria-valuemax={95}
                  aria-valuenow={Math.round(splitPct)}
                  aria-hidden={!isCompare}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerEnd}
                  onPointerCancel={onPointerEnd}
                  onKeyDown={onCompareKeyDown}
                >
                  <img
                    src={shot05Light}
                    alt="小程序浅色模式今日记录界面"
                    loading="lazy"
                    decoding="async"
                  />
                  <div
                    className="compare-dark-layer"
                    style={{ clipPath: `inset(0 0 0 ${splitPct}%)` }}
                  >
                    <img
                      src={shot05Dark}
                      alt="小程序深色模式今日记录界面"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="compare-handle" style={{ left: `${splitPct}%` }}>
                    <div className="compare-knob" aria-hidden="true">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m9 18-6-6 6-6" />
                        <path d="m15 6 6 6-6 6" />
                      </svg>
                    </div>
                  </div>
                  <div className="compare-labels" aria-hidden="true">
                    <span>日间</span>
                    <span>夜间</span>
                  </div>
                </div>
              </div>
            </div>
            <span className="screen-caption">{STEPS[step]?.caption}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
