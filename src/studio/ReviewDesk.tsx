import { useState } from 'react'
import {
  DRAFTS,
  LAYER_LABELS,
  REVIEW_WORDS,
  type ReviewMap,
  type ReviewWord,
  STATUS_META,
} from './data'

type Props = {
  reviewState: ReviewMap
  onApprove: (word: ReviewWord) => void
  onSendBack: (word: ReviewWord, reason: string) => void
  onRegenerate: (word: ReviewWord) => void
}

const DEFAULT_BACK_REASON = '阅读里押金由谁退还没写清楚，补上主语。'

export function ReviewDesk({ reviewState, onApprove, onSendBack, onRegenerate }: Props) {
  const [curWord, setCurWord] = useState<ReviewWord>('deposit')
  const [curLayer, setCurLayer] = useState(0)
  const [showingReason, setShowingReason] = useState(false)
  const [reasonDraft, setReasonDraft] = useState(DEFAULT_BACK_REASON)

  const counts = { wait: 0, ok: 0, back: 0 }
  for (const word of REVIEW_WORDS) {
    counts[reviewState[word].status] += 1
  }

  const current = reviewState[curWord]
  const statusMeta = STATUS_META[current.status]
  const layers = DRAFTS[curWord] ?? DRAFTS.deposit ?? []
  const activeLayer = layers[curLayer] ?? layers[0]

  const selectWord = (word: ReviewWord) => {
    setCurWord(word)
    setShowingReason(false)
  }

  const openSendBack = () => {
    setReasonDraft(current.reason || DEFAULT_BACK_REASON)
    setShowingReason(true)
  }

  const confirmSendBack = () => {
    const trimmed = reasonDraft.trim()
    if (!trimmed) return
    onSendBack(curWord, trimmed)
    setShowingReason(false)
  }

  return (
    <section className="band alt" id="review" aria-labelledby="review-heading">
      <div className="wrap">
        <div className="sec-head">
          <h2 id="review-heading">
            <span className="split-line">
              <span className="split-inner">每一份草稿，</span>
            </span>
            <span className="split-line">
              <span className="split-inner">都过你这一关。</span>
            </span>
          </h2>
          <span className="sample-tag">示例数据 · 托福·综合词汇 · 非官方内容</span>
        </div>

        <div className="review-meta-row">
          <span className="tag accent">
            待审核 {counts.wait} · 已批准 {counts.ok} · 已退回 {counts.back}
          </span>
        </div>

        <div className="review-grid">
          <ul className="queue-list" id="reviewQueue" aria-label="审核队列">
            {REVIEW_WORDS.map((word) => {
              const meta = STATUS_META[reviewState[word].status]
              return (
                <li key={word}>
                  <button
                    type="button"
                    className="queue-btn"
                    aria-current={word === curWord ? 'true' : undefined}
                    onClick={() => selectWord(word)}
                  >
                    <span lang="en">{word}</span>
                    <span className={`tag ${meta.tone}`}>{meta.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="sheet-card" id="reviewSheet">
            <div className="sheet-top">
              <div>
                <h3 className="sheet-word" lang="en">
                  {curWord}
                </h3>
                <span className="sheet-meta">
                  草稿 v{current.version} · 助手起草 · 结构检查通过
                </span>
              </div>
              <span className={`tag ${statusMeta.tone}`}>{statusMeta.label}</span>
            </div>

            <div className="layer-tabs" role="tablist" aria-label="词条五部分内容">
              {LAYER_LABELS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  className="l-tab"
                  role="tab"
                  aria-selected={idx === curLayer}
                  onClick={() => setCurLayer(idx)}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeLayer && (
              <div className="layer-pane" role="tabpanel">
                <p className="en" lang="en">
                  {activeLayer.before}
                  {activeLayer.mark && <mark>{activeLayer.mark}</mark>}
                  {activeLayer.after}
                </p>
                <p className="zh">{activeLayer.zh}</p>
              </div>
            )}

            {showingReason && (
              <div className="reason-box">
                <textarea
                  maxLength={200}
                  aria-label="退回原因"
                  value={reasonDraft}
                  onChange={(e) => setReasonDraft(e.target.value)}
                />
                <div className="reason-foot">
                  <span className="reason-hint">退回原因必填，会写进审计记录。</span>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => setShowingReason(false)}
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      className="btn btn-bad btn-sm"
                      disabled={!reasonDraft.trim()}
                      onClick={confirmSendBack}
                    >
                      确认退回
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!showingReason && (
              <div className="sheet-foot">
                {current.status === 'wait' && (
                  <>
                    <div className="btn-row">
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        onClick={() => onApprove(curWord)}
                      >
                        批准
                      </button>
                      <button type="button" className="btn btn-bad btn-sm" onClick={openSendBack}>
                        退回草稿
                      </button>
                    </div>
                    <span className="foot-hint">批准 = 文本冻结，发布前学习端不可见</span>
                  </>
                )}

                {current.status === 'ok' && (
                  <>
                    <span className="tag ok">已批准 v{current.version} · 文本已冻结</span>
                    <span className="foot-hint">已加入下方「发布与回滚」可选清单</span>
                  </>
                )}

                {current.status === 'back' && (
                  <>
                    <span className="tag bad">已退回：{current.reason}</span>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => onRegenerate(curWord)}
                    >
                      带说明重新生成 v{current.version + 1}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
