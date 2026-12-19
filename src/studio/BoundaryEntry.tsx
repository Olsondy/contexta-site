import loomMark from '../assets/edition-loom-mark.webp'
import { STUDIO_ADMIN_URL } from '../content/site'
import { Footer } from '../shared/Footer'

export function BoundaryEntry() {
  return (
    <>
      <section className="band alt" id="bound" aria-labelledby="bound-heading">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="bound-heading">
              <span className="split-line">
                <span className="split-inner">助手负责多，</span>
              </span>
              <span className="split-line">
                <span className="split-inner">你负责对。</span>
              </span>
            </h2>
          </div>

          <div className="bound-grid">
            <div className="bound-card">
              <h3>
                <span>助手</span>
                <span className="tag accent">只交草稿</span>
              </h3>
              <ul className="bound-list">
                <li>查词本、内容统计和任务</li>
                <li>问清要求，推荐选词</li>
                <li>出方案，等你确认</li>
                <li>后台成批起草，只交草稿</li>
                <li className="forbid">批准、发布、改历史</li>
              </ul>
            </div>

            <div className="bound-card human">
              <h3>
                <span>你</span>
                <span className="tag ok">最终把关</span>
              </h3>
              <ul className="bound-list">
                <li>说需求，确认方案</li>
                <li>逐条审核，批准或退回</li>
                <li>退回写明原因</li>
                <li>按词本发布，需要时启用旧版</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="band" id="entry" aria-labelledby="entry-heading">
        <div className="wrap">
          <h2 id="entry-heading">
            <span className="split-line">
              <span className="split-inner">给做内容的人。</span>
            </span>
          </h2>

          <div className="entry-grid">
            <div className="entry-col primary">
              <div className="entry-label">团队使用</div>
              <p className="entry-title">Edition Loom 管理端</p>
              <a className="btn btn-accent" href={STUDIO_ADMIN_URL}>
                进入管理端
              </a>
            </div>
            <div className="entry-col">
              <div className="entry-label brass">想练单词？</div>
              <p className="entry-title">Contexta｜语境助手</p>
              <a className="btn btn-soft cross" href="/learn/">
                了解 Contexta
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="site-foot-wrap">
        <div className="wrap">
          <Footer
            className="site-foot"
            brand={
              <>
                <img className="loom-mark" src={loomMark} alt="" width={22} height={22} />
                <span>Edition Loom</span>
              </>
            }
          />
        </div>
      </div>
    </>
  )
}
