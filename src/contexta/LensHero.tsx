import { useEffect, useRef } from 'react'
import { WORDS } from '../content/words'
import { mark } from './deck'
import { mountLens, type WallSentence } from './lens'

// Interleave words so neighbouring sentences differ.
const ORDER: WallSentence[] = (() => {
  const byWord = new Map<string, WallSentence[]>()
  for (const w of WORDS)
    for (const s of w.senses)
      for (const e of s.examples) {
        const list = byWord.get(w.word) ?? []
        list.push({ ...e, w: w.word })
        byWord.set(w.word, list)
      }
  const lists = [...byWord.values()]
  const total = lists.reduce((n, l) => n + l.length, 0)
  const order: WallSentence[] = []
  for (let i = 0; order.length < total; i++)
    for (const list of lists) {
      const e = list[i]
      if (e) order.push(e)
    }
  return order
})()

const WALL = ORDER.map((e, i) => `<span class="s" data-i="${i}">${mark(e.en, e.t)}</span>`).join(
  ' ',
)

export function LensHero() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => (ref.current ? mountLens(ref.current, ORDER) : undefined), [])
  return (
    <section className="lens-hero" ref={ref} aria-labelledby="hero-title">
      <div className="field">
        <div
          className="wall"
          data-wall
          lang="en"
          aria-hidden="true"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static, escaped sample sentences
          dangerouslySetInnerHTML={{ __html: WALL }}
        />
        <div className="lens" data-lens aria-hidden="true">
          <div
            className="wall"
            data-wall-lens
            lang="en"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: static, escaped sample sentences
            dangerouslySetInnerHTML={{ __html: WALL }}
          />
        </div>
      </div>
      <div className="ring" data-ring aria-hidden="true">
        <svg viewBox="19 19 62 62" aria-hidden="true">
          <path
            d="M69 26 A31 31 0 1 1 27 67"
            fill="none"
            stroke="currentColor"
            strokeWidth=".9"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <g fill="currentColor">
            <circle cx="58" cy="30.5" r=".9" />
            <circle cx="46" cy="27" r=".7" opacity=".6" />
            <circle className="knob" cx="27" cy="67" r="2" />
          </g>
        </svg>
      </div>
      <div className="grip" data-grip aria-hidden="true" />
      <p className="cap" data-cap aria-hidden="true" />
      <div className="claim wrap">
        <h1 id="hero-title">
          把单词
          <br />
          放回语境里。
        </h1>
        <div className="claim-side">
          <p className="kicker">示例语境 · 托福·综合词汇 · 非官方内容</p>
          <p>选一个词，做完它的语境题组，立刻看到解析和易混词辨析。</p>
          <a className="btn" href="#get">
            打开小程序
          </a>
        </div>
      </div>
    </section>
  )
}
