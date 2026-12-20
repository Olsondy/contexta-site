import { Fragment, useRef, useState } from 'react'
import { DEPOSIT_QUIZZES, DEPOSIT_SENSES, type QuizOption } from '../content/quiz'

function renderHighlightedExample(en: string, target: string) {
  const re = new RegExp(`\\b(${target})\\b`, 'i')
  const match = re.exec(en)
  if (!match || match.index === undefined) return en
  const before = en.slice(0, match.index)
  const hit = match[0]
  const after = en.slice(match.index + hit.length)
  return (
    <>
      {before}
      <span className="t">{hit}</span>
      {after}
    </>
  )
}

export function TryQuiz() {
  const [curIdx, setCurIdx] = useState(0)
  const [pickedKey, setPickedKey] = useState<QuizOption['key'] | null>(null)
  const [revealedDirectly, setRevealedDirectly] = useState(false)
  const [assist, setAssist] = useState(false)
  const [sensesExpanded, setSensesExpanded] = useState(false)
  const firstOptRef = useRef<HTMLButtonElement>(null)

  const quiz = DEPOSIT_QUIZZES[curIdx] ?? DEPOSIT_QUIZZES[0]
  if (!quiz) return null

  const answered = pickedKey !== null || revealedDirectly
  const isCorrect = pickedKey === quiz.answerKey

  const switchQuiz = (nextIdx: number) => {
    setCurIdx(nextIdx)
    setPickedKey(null)
    setRevealedDirectly(false)
    setSensesExpanded(false)
  }

  const resetCurrent = () => {
    setPickedKey(null)
    setRevealedDirectly(false)
    setSensesExpanded(false)
    firstOptRef.current?.focus()
  }

  const resultOf = (key: QuizOption['key']) => {
    if (!answered) return undefined
    if (key === quiz.answerKey) return 'correct'
    if (key === pickedKey) return 'wrong'
    return 'other'
  }

  const verdictText = revealedDirectly
    ? `已查看答案（${quiz.answerKey}）· 记入需复习`
    : isCorrect
      ? `回答正确（${quiz.answerKey}）· 原文依据已高亮`
      : `选择 ${pickedKey}，正确答案 ${quiz.answerKey} · 已记入需复习`

  // Group adjacent evidence segments so background highlight stays continuous across target word
  const renderPassage = () => {
    const out: React.ReactNode[] = []
    let evBuf: React.ReactNode[] = []
    const flushEv = (key: string) => {
      if (evBuf.length) {
        out.push(
          <span key={key} className="ev">
            {evBuf}
          </span>,
        )
        evBuf = []
      }
    }
    let offset = 0
    for (const seg of quiz.passage) {
      const segKey = `${quiz.id}-${offset}`
      offset += seg.text.length
      const node = seg.target ? (
        <span key={segKey} className="target">
          {seg.text}
        </span>
      ) : (
        <Fragment key={segKey}>{seg.text}</Fragment>
      )
      if (seg.evidence) {
        evBuf.push(node)
      } else {
        flushEv(`ev-${segKey}`)
        out.push(node)
      }
    }
    flushEv('ev-end')
    return out
  }

  return (
    <section className="band" id="try" aria-labelledby="try-title">
      <div className="wrap">
        <div className="sec-head">
          <h2 id="try-title">
            <span className="split-line">
              <span className="split-inner">刚在片子里见过的 deposit，</span>
            </span>
            <span className="split-line">
              <span className="split-inner">现在自己判一次。</span>
            </span>
          </h2>
        </div>

        <div
          className="quiz-shell"
          id="quizShell"
          data-answered={String(answered)}
          data-assist={String(assist)}
        >
          <div className="quiz-bar">
            <div className="quiz-tabs" role="tablist" aria-label="示例题切换">
              {DEPOSIT_QUIZZES.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  className="q-tab"
                  role="tab"
                  aria-selected={idx === curIdx}
                  onClick={() => switchQuiz(idx)}
                >
                  {q.tabLabel}
                </button>
              ))}
            </div>
            <div className="quiz-tools">
              <span className="sample-tag">托福·综合词汇 · 非官方内容</span>
              <button
                type="button"
                className="tool-btn"
                aria-pressed={assist}
                onClick={() => setAssist((v) => !v)}
              >
                {assist ? '中文辅助：开' : '中文辅助：关'}
              </button>
              <button
                type="button"
                className="tool-btn"
                onClick={() => {
                  if (!answered) setRevealedDirectly(true)
                }}
              >
                直接查看答案
              </button>
            </div>
          </div>

          <div className="quiz-grid">
            <div>
              <p className="passage" id="qPassage" lang="en">
                {renderPassage()}
              </p>
              <div className="assist-block">{quiz.passageZh}</div>
              <p className="prompt-en" id="qPromptEn" lang="en">
                {quiz.promptEn}
              </p>
              <div className="assist-block">{quiz.promptZh}</div>

              <div className="explain-box" id="explainBox">
                <span className={`verdict-pill ${isCorrect ? 'ok' : 'bad'}`}>{verdictText}</span>
                <div className="evidence-block">
                  <strong>依据与定论</strong>
                  <p>{quiz.evidenceZh}</p>
                </div>
                <div className="cmp-grid">
                  <div className="cmp-col good">
                    <h4>正确项关键点</h4>
                    <p>{quiz.cmpGood}</p>
                  </div>
                  <div className="cmp-col trap">
                    <h4>最强迷惑项辨析</h4>
                    <p>{quiz.cmpTrap}</p>
                  </div>
                </div>
                <div className="explain-actions">
                  <button type="button" className="btn btn-line" onClick={resetCurrent}>
                    重新作答
                  </button>
                  <button
                    type="button"
                    className="btn btn-accent"
                    onClick={() => switchQuiz((curIdx + 1) % DEPOSIT_QUIZZES.length)}
                  >
                    换下一道 deposit 语境题
                  </button>
                </div>
              </div>
            </div>

            <ul className="opt-list" id="optList">
              {quiz.options.map((opt, idx) => (
                <li key={opt.key} className="opt-item">
                  <button
                    ref={idx === 0 ? firstOptRef : undefined}
                    type="button"
                    className="opt-btn"
                    data-result={resultOf(opt.key)}
                    aria-disabled={answered || undefined}
                    onClick={() => {
                      if (!answered) setPickedKey(opt.key)
                    }}
                  >
                    <span className="opt-key">{opt.key}</span>
                    <span>
                      <span className="opt-en" lang="en">
                        {opt.en}
                      </span>
                      <span className="opt-zh">{opt.zh}</span>
                      <span className="opt-why">{opt.why}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="more-senses" id="moreSenses">
            <button
              type="button"
              className="more-senses-toggle"
              aria-expanded={sensesExpanded}
              aria-controls="moreSensesPanel"
              onClick={() => setSensesExpanded((v) => !v)}
            >
              <span>deposit 的 4 个意思</span>
              <span className="more-senses-action">
                <span>{sensesExpanded ? '收起' : '展开'}</span>
                <svg
                  className="more-senses-chev"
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
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </button>
            <div className="more-senses-panel" id="moreSensesPanel" hidden={!sensesExpanded}>
              <ul className="more-senses-grid">
                {DEPOSIT_SENSES.map((s, idx) => {
                  const isCurrent = idx === quiz.senseIndex
                  return (
                    <li
                      key={`${s.pos}-${s.zh}`}
                      className="sense-item"
                      data-current={isCurrent ? 'true' : undefined}
                    >
                      <div className="sense-head">
                        <span className="sense-pos">{s.pos}</span>
                        <span className="sense-zh">{s.zh}</span>
                        {isCurrent && <span className="sense-cur">本题</span>}
                      </div>
                      <p className="sense-en" lang="en">
                        {renderHighlightedExample(s.exampleEn, s.target)}
                      </p>
                      <p className="sense-cn">{s.exampleZh}</p>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
