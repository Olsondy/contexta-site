import { useEffect, useRef, useState } from 'react'
import { WORDS } from '../content/words'
import { mountDeck } from './deck'

const STEPS = [
  ['翻开词卡', '词义、音标、例句和中文译文，一张卡看完。'],
  ['读一段语境', '同一个词放进一段短文里，再读一遍。'],
  ['做它的题组', '每个词一组语境题，中文辅助随时开关。'],
  ['看懂为什么', '逐项解析，最强迷惑项单独拿出来比。'],
  ['记下学完', '题组做完计入完整学完，答错的留在需复习。'],
] as const

export function Loop() {
  const deck = useRef<HTMLDivElement>(null)
  const [flipped, setFlipped] = useState(false)
  useEffect(
    () => (deck.current ? mountDeck(deck.current, WORDS, { onFlip: setFlipped }) : undefined),
    [],
  )
  return (
    <section className="loop wrap" aria-labelledby="loop-title">
      <p className="kicker">One word · 5–10 min</p>
      <h2 id="loop-title">一个词，一次完整的练习。</h2>
      <div className="loop-body">
        <ol className="index">
          {STEPS.map(([title, text], i) => (
            <li key={title} className={i === 0 && flipped ? 'on' : undefined}>
              <span className="n">{`0${i + 1}`}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <aside className="loop-aside" aria-label="示例词卡">
          <div className="deck" ref={deck}>
            <p className="deck-hint" aria-hidden="true">
              <span>
                <b>拖走</b>换词
              </span>
              <span>
                <b>轻点</b>翻面
              </span>
            </p>
          </div>
        </aside>
      </div>
    </section>
  )
}
