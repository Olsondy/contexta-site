import { useRef, useState } from 'react'

type Option = { key: string; en: string; zh: string; why: string; correct?: boolean }

const OPTIONS: Option[] = [
  {
    key: 'A',
    en: 'A rental fee kept by the observatory.',
    zh: '由天文台收取且不退还的租金。',
    why: '同样涉及借用时交钱，但不退还的租金与本句明确的退还条件不符。',
  },
  {
    key: 'B',
    en: 'The full price paid to own the telescope.',
    zh: '为拥有望远镜而支付的全款。',
    why: '阿米尔是在借望远镜，之后还要归还，并非购买。',
  },
  {
    key: 'C',
    en: 'A payment for repairing an already broken telescope.',
    zh: '为维修一台已经损坏的望远镜而支付的钱。',
    why: '文中没有说望远镜已经损坏，也没有维修付款。',
  },
  {
    key: 'D',
    en: 'Money held as security for the borrowed telescope.',
    zh: '为借出的望远镜提供担保而暂时保留的钱。',
    why: '准确体现为了保证仪器完好归还而暂时交钱的含义。',
    correct: true,
  },
]

export function TryQuiz() {
  const [picked, setPicked] = useState<string | null>(null)
  const [assist, setAssist] = useState(false)
  const first = useRef<HTMLButtonElement>(null)
  const answered = picked !== null
  const resultOf = (o: Option) =>
    !answered ? undefined : o.correct ? 'correct' : o.key === picked ? 'wrong' : 'other'

  return (
    <section className="try wrap" id="try" aria-labelledby="try-title">
      <div className="try-head">
        <h2 id="try-title">试一题。</h2>
        <p className="kicker">Try one · deposit</p>
      </div>
      <div
        className="quiz"
        data-state={answered ? 'answered' : undefined}
        data-assist={assist ? '' : undefined}
      >
        <div>
          <div className="q-meta">
            <span>托福·综合词汇 · 非官方内容</span>
            <button
              type="button"
              className="assist"
              aria-pressed={assist}
              onClick={() => setAssist(!assist)}
            >
              <i />
              中文辅助
            </button>
          </div>
          <p className="passage" lang="en">
            To borrow a telescope from the campus observatory, Amir left a{' '}
            <span className="t">deposit</span> that{' '}
            <span className="ev">
              would be returned when he brought the instrument back undamaged
            </span>
            .
          </p>
          <p className="zh">
            为了从校园天文台借用望远镜，阿米尔交了一笔押金；在他完好无损地归还仪器后，这笔钱会退还。
          </p>
          <p className="prompt" lang="en">
            What does deposit mean in this context?
          </p>
          <p className="zh">deposit 在此语境中是什么意思？</p>
          {answered && (
            <div className="explain">
              <div className="row">
                <h3>依据</h3>
                <p>钱会在仪器完好归还后退还，说明它是借用设备时提供的担保，即押金。</p>
              </div>
              <div className="row">
                <h3>最强迷惑项对比</h3>
                <p>
                  区别在于这笔钱是临时担保还是借用服务的费用。A
                  表示天文台保留的租金，无法解释文中的退款；D 能解释满足条件后退钱的安排。
                </p>
              </div>
              <div className="after">
                <button
                  type="button"
                  className="btn line"
                  onClick={() => {
                    setPicked(null)
                    first.current?.focus()
                  }}
                >
                  重新作答
                </button>
                <a className="btn" href="#get">
                  去小程序继续
                </a>
              </div>
            </div>
          )}
        </div>
        <ul className="opts">
          {OPTIONS.map((o, i) => (
            <li key={o.key}>
              <button
                type="button"
                className="opt"
                ref={i === 0 ? first : undefined}
                data-result={resultOf(o)}
                aria-disabled={answered || undefined}
                onClick={() => !answered && setPicked(o.key)}
              >
                <b>{o.key}</b>
                <span lang="en">{o.en}</span>
                <em className="zh">{o.zh}</em>
                <em className="why">{o.why}</em>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
