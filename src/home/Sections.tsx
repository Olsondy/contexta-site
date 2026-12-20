import { Fragment, useState } from 'react'
import loomMark from '../assets/edition-loom-mark.webp'
import { DEPOSIT_QUIZZES, type QuizOption } from '../content/quiz'
import { H5_LINK } from '../content/site'
import { ContextaMark } from '../shared/marks'
import { CopyName } from './CopyName'
import { LOOM_STEPS } from './content'
import './sections.css'

const telescopeQuiz = DEPOSIT_QUIZZES.find((quiz) => quiz.id === 'deposit-security')

function Trial() {
  const [selected, setSelected] = useState<QuizOption | null>(null)
  const [assist, setAssist] = useState(false)
  if (!telescopeQuiz) throw new Error('The deposit-security quiz is missing')

  const quiz = telescopeQuiz
  const target = quiz.passage.find((segment) => segment.target)?.text
  const correct = selected?.key === quiz.answerKey

  return (
    <section className="home-trial" aria-labelledby="home-trial-title">
      <div className="home-section-container">
        <div className="home-trial-grid">
          <h2 id="home-trial-title" className="home-section-title">
            <span className="split-line">
              <span className="split-inner">试一题</span>
            </span>
          </h2>
          <div className="home-quiz">
            <div className="home-quiz-top">
              <div className="home-quiz-meta">
                <span className="home-quiz-word" lang="en">
                  {target}
                </span>
                <span className="home-quiz-source">
                  <span className="home-section-desktop">示例题 · </span>非官方内容
                </span>
              </div>
              <button
                type="button"
                className="home-quiz-assist"
                aria-pressed={assist}
                aria-controls="home-quiz-zh"
                onClick={() => setAssist((value) => !value)}
              >
                中文辅助
              </button>
            </div>
            <p className="home-quiz-sentence" lang="en">
              {quiz.passage.map((segment) => (
                <Fragment key={segment.text}>
                  {segment.target ? <mark>{segment.text}</mark> : segment.text}
                </Fragment>
              ))}
            </p>
            <p className="home-quiz-zh" id="home-quiz-zh" hidden={!assist}>
              {quiz.passageZh}
            </p>
            <p className="home-quiz-prompt home-section-desktop">{quiz.promptZh}</p>
            <fieldset className="home-quiz-options" aria-label={quiz.promptZh}>
              {quiz.options.map((option) => {
                const correctOption = selected && option.key === quiz.answerKey
                const wrongOption = selected?.key === option.key && !correctOption
                const state = correctOption ? 'correct' : wrongOption ? 'wrong' : undefined
                return (
                  <button
                    key={option.key}
                    type="button"
                    className="home-quiz-option"
                    data-result={state}
                    aria-pressed={selected?.key === option.key}
                    onClick={() => setSelected(option)}
                  >
                    <span className="home-quiz-key">{option.key}</span>
                    <span>
                      <span className="home-section-desktop" lang="en">
                        {option.en}
                      </span>
                      <span className="home-section-desktop">（</span>
                      {option.zh}
                      <span className="home-section-desktop">）</span>
                    </span>
                  </button>
                )
              })}
            </fieldset>
            <div className="home-quiz-feedback" aria-live="polite">
              {selected && (
                <div className="home-quiz-explain">
                  <strong>{correct ? '答对了。' : `应选 ${quiz.answerKey}。`}</strong>
                  {!correct && ` ${selected.why}`}
                  {` ${quiz.evidenceZh}`}
                </div>
              )}
            </div>
          </div>
          <a className="home-section-route home-trial-route" href="/learn/">
            了解语境助手 <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  )
}

function LoomOverview() {
  return (
    <section className="home-loom-overview" aria-labelledby="home-loom-title">
      <div className="home-section-container home-loom-container">
        <div className="home-loom-heading">
          <div className="home-section-brand">
            <img src={loomMark} alt="" width={28} height={28} decoding="async" />
            <strong>Edition Loom</strong>
          </div>
          <h2 className="home-section-title" id="home-loom-title">
            <span className="split-line">
              <span className="split-inner">每道题都在这里审定</span>
            </span>
          </h2>
        </div>
        <p className="home-loom-description">
          <span className="home-section-desktop">
            Edition Loom
            是内容团队的词库与题库工作台。语境助手里的每句例句、每组题和迷惑项辨析，都在发布前完成人工审核并冻结，不临场生成。
          </span>
          <span className="home-section-mobile">
            语境助手里的每组题和辨析，都在发布前完成人工审核并冻结，不在练习中临时生成。
          </span>
        </p>
        <ol className="home-loom-track">
          {LOOM_STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>
                <span className="home-section-desktop">{step.desktop}</span>
                <span className="home-section-mobile">{step.mobile}</span>
              </p>
            </li>
          ))}
        </ol>
        <a className="home-section-route home-loom-route" href="/studio/">
          了解 Edition Loom <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="home-closing" aria-labelledby="home-closing-title">
      <div className="home-section-container">
        <div className="home-closing-grid">
          <div className="home-closing-primary">
            <div>
              <div className="home-closing-brand">
                <ContextaMark />
                <span>Contexta｜语境助手</span>
              </div>
              <h2 id="home-closing-title">
                <span className="split-line">
                  <span className="split-inner">
                    <span className="home-section-desktop">现在</span>开始第一次语境练习
                  </span>
                </span>
              </h2>
            </div>
            <div className="home-closing-actions">
              <CopyName />
              <a className="home-section-route home-section-desktop" href="/learn/">
                了解语境助手 <span aria-hidden="true">→</span>
              </a>
              {H5_LINK ? (
                <a className="home-section-desktop home-closing-h5" href={H5_LINK}>
                  打开网页版
                </a>
              ) : (
                <span className="home-section-desktop home-closing-h5" aria-disabled="true">
                  网页版 · 敬请期待
                </span>
              )}
            </div>
          </div>
          <div className="home-closing-secondary">
            <div className="home-closing-loom">
              <img src={loomMark} alt="" width={32} height={32} decoding="async" />
              <h3>Edition Loom</h3>
            </div>
            <a className="home-closing-studio" href="/studio/" aria-label="了解 Edition Loom">
              <span className="home-section-desktop">了解 Edition Loom</span>
              <span className="home-section-mobile">了解</span> <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Sections() {
  return (
    <>
      <Trial />
      <LoomOverview />
      <Closing />
    </>
  )
}
