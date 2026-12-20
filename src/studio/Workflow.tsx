import { useState } from 'react'
import {
  type AuditEntry,
  BATCH_WORDS,
  type BatchMap,
  type BatchWord,
  INITIAL_BATCH_STATE,
  INITIAL_RELEASES,
  REVIEW_WORDS,
  type ReleaseEntry,
  type ReviewMap,
  WORKFLOW_STEPS,
} from './data'

type Props = {
  reviewState: ReviewMap
  auditLogs: readonly AuditEntry[]
  onPushAudit: (action: string, detail: string) => void
}

const CLARIFY_GROUPS = [
  { label: '学习用途', tone: 'ok' },
  { label: '用途要求', tone: 'ok' },
  { label: '词本去向', tone: 'ok' },
  { label: '生成目标', tone: 'ok' },
  { label: '训练形式', tone: 'accent' },
] as const

const EXPLAIN_OPTIONS = ['每个选项都解释（建议）', '只解释正确项'] as const

export function Workflow({ reviewState, auditLogs, onPushAudit }: Props) {
  const [step, setStep] = useState(0)
  const [explainDepth, setExplainDepth] = useState<string>(EXPLAIN_OPTIONS[0])
  const [proposalConfirmed, setProposalConfirmed] = useState(false)
  const [batchState, setBatchState] = useState<BatchMap>(INITIAL_BATCH_STATE)
  const [selectedBatchWord, setSelectedBatchWord] = useState<BatchWord>('vary')
  const [releases, setReleases] = useState<readonly ReleaseEntry[]>(INITIAL_RELEASES)
  const [activeRelease, setActiveRelease] = useState('v2')

  const approvedWords = REVIEW_WORDS.filter((word) => reviewState[word].status === 'ok')
  const waitingWords = REVIEW_WORDS.filter((word) => reviewState[word].status === 'wait')
  const currentBatch = batchState[selectedBatchWord]

  const handleConfirmPlan = () => {
    if (proposalConfirmed) return
    setProposalConfirmed(true)
    onPushAudit('确认方案', '托福·综合词汇 · 8 词批次')
  }

  const handleRetryBatch = () => {
    setBatchState((prev) => ({
      ...prev,
      [selectedBatchWord]: { status: 'draft', version: 1 },
    }))
    onPushAudit('批次重试', `${selectedBatchWord} → 草稿 v1`)
  }

  const handleRegenBatch = () => {
    const nextVersion = batchState[selectedBatchWord].version + 1
    setBatchState((prev) => ({
      ...prev,
      [selectedBatchWord]: { status: 'draft', version: nextVersion },
    }))
    onPushAudit('带说明重写', `${selectedBatchWord} → 草稿 v${nextVersion}`)
  }

  const handlePublish = () => {
    const nextId = `v${releases.length + 1}`
    const nextRelease: ReleaseEntry = {
      id: nextId,
      count: approvedWords.length,
      note: `新发布 · 含 ${approvedWords.join(' / ')}`,
    }
    setReleases((prev) => [nextRelease, ...prev])
    setActiveRelease(nextId)
    onPushAudit('发布版本', `托福·综合词汇 ${nextId}（${approvedWords.length} 词）`)
  }

  const handleRollback = (releaseId: string) => {
    setActiveRelease(releaseId)
    onPushAudit('回滚版本', `重新启用 ${releaseId}`)
  }

  return (
    <section className="band" id="flow" aria-labelledby="flow-heading">
      <div className="wrap">
        <div className="sec-head">
          <h2 id="flow-heading">
            <span className="split-line">
              <span className="split-inner">从一句话需求到词本发布，</span>
            </span>
            <span className="split-line">
              <span className="split-inner">每一步都可控。</span>
            </span>
          </h2>
        </div>

        <div className="loop-grid">
          <div className="step-list" id="stepList" role="tablist" aria-label="五步工作流">
            <span className="step-indicator" aria-hidden="true" />
            {WORKFLOW_STEPS.map((item, idx) => (
              <button
                key={item.no}
                type="button"
                className="loop-step"
                role="tab"
                aria-selected={idx === step}
                onClick={() => setStep(idx)}
              >
                <span className="step-no">{item.no}</span>
                <span>
                  <span className="step-head-line">
                    <strong className="step-title">{item.title}</strong>
                    <span className={item.roleTone === 'accent' ? 'tag accent' : 'tag'}>
                      {item.role}
                    </span>
                  </span>
                  <span className="step-desc">{item.desc}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="panel-stage" id="flowPanel" role="tabpanel">
            {step === 0 && (
              <>
                <div>
                  <div className="panel-head">
                    <strong>澄清分组进度</strong>
                    <span className="tag accent">5 / 5 训练形式</span>
                  </div>
                  <div className="chip-row panel-groups">
                    {CLARIFY_GROUPS.map((group) => (
                      <span key={group.label} className={`tag ${group.tone}`}>
                        {group.label}
                      </span>
                    ))}
                  </div>
                  <div className="panel-well">
                    <p className="panel-question">托福 · 解析写到什么程度？</p>
                    <div className="chip-row">
                      {EXPLAIN_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className="chip"
                          aria-pressed={explainDepth === opt}
                          onClick={() => setExplainDepth(opt)}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="panel-foot-note">
                  先查词本与已有内容再提问；已审核通过的词条可直接复用，不重复起草。
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div>
                  <div className="panel-head">
                    <strong>内容方案 · 托福</strong>
                    <span className={proposalConfirmed ? 'tag ok' : 'tag wait'}>
                      {proposalConfirmed ? '已确认冻结' : '待确认'}
                    </span>
                  </div>
                  <div className="panel-well">
                    <dl className="ws-dl plan-dl">
                      <div>
                        <dt>词本</dt>
                        <dd>托福·综合词汇（已有词本）</dd>
                      </div>
                      <div>
                        <dt>主题</dt>
                        <dd>校园生活（复用已有主题）</dd>
                      </div>
                      <div>
                        <dt>词条</dt>
                        <dd lang="en">
                          deposit · vary · tend · range · settle · attract · measure{' '}
                          <span className="tag accent">新登记</span> · establish{' '}
                          <span className="tag accent">新登记</span>
                        </dd>
                      </div>
                      <div>
                        <dt>每词</dt>
                        <dd>词卡 · 短阅读 · 3 道语境题 · 逐项解析 · 易混辨析</dd>
                      </div>
                    </dl>
                  </div>
                </div>
                <div className="panel-foot-note">
                  <span>确认后才登记新词并创建批次，任一步失败全部撤回。</span>
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    disabled={proposalConfirmed}
                    onClick={handleConfirmPlan}
                  >
                    {proposalConfirmed ? '已创建批次' : '确认方案'}
                  </button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <div className="panel-head">
                    <strong>逐词后台批次（8 词）</strong>
                    <span className="sample-tag">单个失败不影响其余词条</span>
                  </div>
                  <div className="batch-grid">
                    {BATCH_WORDS.map((word) => {
                      const item = batchState[word]
                      return (
                        <button
                          key={word}
                          type="button"
                          className="word-tile"
                          aria-pressed={word === selectedBatchWord}
                          onClick={() => setSelectedBatchWord(word)}
                        >
                          <b lang="en">{word}</b>
                          <span className={item.status === 'fail' ? 'tag bad' : 'tag ok'}>
                            {item.status === 'fail' ? '失败' : `草稿 v${item.version}`}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="panel-well batch-detail">
                    {currentBatch.status === 'fail' ? (
                      <>
                        <p>
                          <strong lang="en">{selectedBatchWord}</strong>{' '}
                          执行失败：超时。重试沿用同一方案，历史记录保留。
                        </p>
                        <div className="msg-actions">
                          <button
                            type="button"
                            className="btn btn-accent btn-sm"
                            onClick={handleRetryBatch}
                          >
                            重试 {selectedBatchWord}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p>
                          <strong lang="en">{selectedBatchWord}</strong> 已生成草稿 v
                          {currentBatch.version}。可写补充说明让助手出新版本，旧版不覆盖。
                        </p>
                        <div className="msg-actions">
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={handleRegenBatch}
                          >
                            带说明重新生成 v{currentBatch.version + 1}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="panel-foot-note">所有草稿须先通过结构与一致性检查才会保存。</div>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <strong>当前审核状态（与上方审核台同步）</strong>
                  <div className="stat-grid">
                    <div className="stat-box">
                      <span>待审核</span>
                      <strong>{waitingWords.length}</strong>
                    </div>
                    <div className="stat-box">
                      <span>已批准（已冻结）</span>
                      <strong className="ok">{approvedWords.length}</strong>
                    </div>
                  </div>
                  <p className="panel-copy">
                    支持单条或一次批量批准最多 100
                    条；退回草稿必须写原因。已批准仅冻结文本，学习者还看不到。
                  </p>
                </div>
                <div className="panel-foot-note">
                  <span>在上方批准的词条会自动进入下一步发布清单。</span>
                  <a className="btn btn-soft btn-sm" href="#review">
                    回到上方审一条 ↑
                  </a>
                </div>
              </>
            )}

            {step === 4 && (
              <div>
                <div className="panel-head wrap-head">
                  <strong>按词本发布 · 托福·综合词汇</strong>
                  <button type="button" className="btn btn-accent btn-sm" onClick={handlePublish}>
                    发布新版本（{approvedWords.length} 词）
                  </button>
                </div>
                <div className="release-list">
                  {releases.map((rel) => (
                    <div key={rel.id} className="release-row">
                      <span>
                        <strong>{rel.id}</strong> · {rel.note}
                      </span>
                      {rel.id === activeRelease ? (
                        <span className="tag ok">生效中</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => handleRollback(rel.id)}
                        >
                          启用此版
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <strong className="audit-heading">实时审计记录</strong>
                <ul className="audit-log">
                  {auditLogs.slice(0, 5).map((entry) => (
                    <li key={entry.id}>
                      <span>
                        <strong>{entry.action}</strong> · {entry.detail}
                      </span>
                      <span>{entry.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
