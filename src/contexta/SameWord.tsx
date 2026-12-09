import { Fragment, useEffect, useRef } from 'react'
import { WORDS } from '../content/words'
import { mountSame } from './same'

const LABELS = ['押金', '沉积物', '存入', '使沉积']
const deposit = WORDS.find((w) => w.word === 'deposit')
const PICK = (deposit?.senses ?? []).slice(0, 4).map((s, i) => ({
  pos: s.pos,
  zh: s.zh,
  ex: s.examples[i === 1 ? 1 : 0] ?? s.examples[0],
}))

export function SameWord() {
  const ref = useRef<HTMLElement>(null)
  useEffect(
    () =>
      ref.current
        ? mountSame(
            ref.current,
            PICK.map((p) => p.pos),
          )
        : undefined,
    [],
  )
  return (
    <section className="same" ref={ref} aria-labelledby="same-title">
      <div className="same-stage" data-same-stage>
        <h2 className="same-title" id="same-title">
          同一个词，换个语境，
          <br />
          就是另一个意思。
        </h2>
        <p className="giant" lang="en">
          <span>deposit</span>
          <sup data-pos>{PICK[0]?.pos}</sup>
        </p>
        <div className="same-foot">
          <ol className="ticks" data-ticks>
            {LABELS.map((l, i) => (
              <li key={l} data-n={`0${i + 1}`}>
                {l}
              </li>
            ))}
          </ol>
          <div className="senses">
            {PICK.map((s) => {
              const ex = s.ex
              if (!ex) return null
              const target = new RegExp(`^${ex.t}\\b`, 'i')
              return (
                <div className="sense" key={s.zh}>
                  <p className="def">{s.zh}</p>
                  <p className="en" lang="en">
                    {ex.en.split(' ').map((w, j) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: words of a fixed sentence
                      <Fragment key={j}>
                        <span className={target.test(w) ? 'w t' : 'w'}>{w}</span>{' '}
                      </Fragment>
                    ))}
                  </p>
                  <p className="cn">{ex.zh}</p>
                </div>
              )
            })}
          </div>
        </div>
        <div className="ring2" data-ring2 aria-hidden="true">
          <svg viewBox="19 19 62 62" aria-hidden="true">
            <path
              d="M69 26 A31 31 0 1 1 27 67"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      </div>
    </section>
  )
}
