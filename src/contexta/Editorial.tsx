const PROOF_ROWS = [
  {
    idx: '01',
    title: '多用途词本',
    body: '按学习用途切换词本，包含雅思、托福等语境练习（非官方内容）。',
  },
  {
    idx: '02',
    title: '解析人工定稿',
    body: '答案、译文与易混词辨析在上线前人工校对，每次回看都前后一致。',
  },
  {
    idx: '03',
    title: '复习自动留痕',
    body: '答错或看答案后自动留待复习，收藏的词随时回原词本继续练。',
  },
] as const

export function Editorial() {
  return (
    <section className="band" id="editorial" aria-labelledby="editorial-title">
      <div className="wrap">
        <div className="sec-head">
          <h2 id="editorial-title">
            <span className="split-line">
              <span className="split-inner">每一题都人工审核后才上线。</span>
            </span>
          </h2>
        </div>

        <div className="proof-list">
          {PROOF_ROWS.map((row) => (
            <div key={row.idx} className="proof-row">
              <span className="proof-idx">{row.idx}</span>
              <span className="proof-h">{row.title}</span>
              <p className="proof-p">{row.body}</p>
            </div>
          ))}
        </div>

        <div className="loom-bar">
          <a className="loom-link" href="/studio/">
            了解 Edition Loom 内容工作台 →
          </a>
        </div>
      </div>
    </section>
  )
}
