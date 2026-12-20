import { useCallback, useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../shared/motion'

type DemoPhase = 'intro' | 'clarify' | 'proposal' | 'drafting' | 'done'

const CLAIM_TEXT = '内容助手起草，你审核定稿。'
const CLAIM_CHARS = [...CLAIM_TEXT].map((char, index) => ({ id: `${index}-${char}`, char }))

const QUESTION_CHOICES = [
  { value: '3 道语境题', label: '3 道语境题（建议）' },
  { value: '5 道语境题', label: '5 道语境题' },
] as const

export function WorkspaceHero() {
  const [phase, setPhase] = useState<DemoPhase>('intro')
  const [pickedChoice, setPickedChoice] = useState<string | null>(null)

  const streamRef = useRef<HTMLDivElement>(null)
  const timersRef = useRef<number[]>([])
  const phaseRef = useRef<DemoPhase>('intro')
  phaseRef.current = phase

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []
  }, [])

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timersRef.current.push(id)
  }, [])

  const confirmPlan = useCallback(() => {
    if (phaseRef.current !== 'proposal') return
    clearTimers()
    setPhase('drafting')
    schedule(() => {
      setPhase('done')
    }, 1300)
  }, [clearTimers, schedule])

  const chooseOption = useCallback(
    (value: string) => {
      if (phaseRef.current !== 'clarify') return
      clearTimers()
      setPickedChoice(value)
      setPhase('proposal')
      if (!prefersReducedMotion()) {
        schedule(() => confirmPlan(), 2200)
      }
    },
    [clearTimers, confirmPlan, schedule],
  )

  const startDemo = useCallback(() => {
    clearTimers()
    setPhase('intro')
    setPickedChoice(null)

    const reduced = prefersReducedMotion()
    schedule(
      () => {
        setPhase('clarify')
        if (!reduced) {
          schedule(() => {
            chooseOption('3 道语境题')
          }, 2400)
        }
      },
      reduced ? 100 : 850,
    )
  }, [clearTimers, schedule, chooseOption])

  useEffect(() => {
    startDemo()
    return clearTimers
  }, [startDemo, clearTimers])

  const visibleMessages = phase === 'intro' ? 1 : phase === 'clarify' ? 2 : 3
  useEffect(() => {
    const el = streamRef.current
    if (!el || visibleMessages < 2) return
    el.scrollTop = el.scrollHeight
  }, [visibleMessages])

  const replay = startDemo

  const showClarify = phase !== 'intro'
  const showProposal = phase === 'proposal' || phase === 'drafting' || phase === 'done'
  const isConfirmed = phase === 'drafting' || phase === 'done'
  const isBusy = phase === 'intro' || phase === 'drafting'

  const sessionStateLabel =
    phase === 'drafting' ? '后台起草中' : phase === 'done' ? '待你审核' : '对话澄清中'

  const agentStatusText =
    phase === 'intro'
      ? '内容助手 · 接收需求'
      : phase === 'clarify'
        ? '内容助手 · 等待你选择'
        : phase === 'proposal'
          ? '内容助手 · 方案已就绪'
          : phase === 'drafting'
            ? '内容助手 · 后台逐词起草'
            : '内容助手 · 草稿已送审'

  const planTag =
    phase === 'proposal'
      ? { cls: 'tag wait', text: '待你确认' }
      : isConfirmed
        ? { cls: 'tag ok', text: '已冻结' }
        : { cls: 'tag', text: '整理中' }

  const planFormText = pickedChoice ? `词卡 · 短阅读 · ${pickedChoice} · 辨析` : '待确认训练形式'

  const batchTag =
    phase === 'drafting'
      ? { cls: 'tag accent', text: '起草中' }
      : phase === 'done'
        ? { cls: 'tag ok', text: '草稿待审' }
        : { cls: 'tag', text: '未创建' }

  const batchProgress = phase === 'drafting' ? '45%' : phase === 'done' ? '100%' : '0%'
  const batchNote =
    phase === 'drafting'
      ? '正在逐词起草并通过结构检查（4 / 8）…'
      : phase === 'done'
        ? '8 份草稿已进入审核队列，等待你批准或退回。'
        : '确认方案前，系统不会创建词条或批次。'

  return (
    <section className="studio-hero" id="studioHero" aria-label="Edition Loom 对话工作台演示">
      <div className="stage-deck">
        <div className="workspace-shell" id="workspaceShell">
          <aside className="ws-sessions" aria-label="方案会话">
            <div>
              <div className="ws-head-row">
                <span>方案会话</span>
                <span>2</span>
              </div>
              <ul className="sess-list">
                <li className="sess-item active">
                  <strong>托福 · 校园生活</strong>
                  <span>{sessionStateLabel}</span>
                </li>
                <li className="sess-item">
                  <strong>雅思 · 环境与生态</strong>
                  <span>已发布 v3</span>
                </li>
              </ul>
            </div>
            <div className="ws-sample-note">
              示例对话与示例数据
              <br />
              托福·综合词汇 · 非官方内容
            </div>
          </aside>

          <div className="ws-chat-col">
            <div className="ws-chat-bar">
              <span className="agent-status">
                <span className={isBusy ? 'agent-orb busy' : 'agent-orb'} aria-hidden="true" />
                <span>{agentStatusText}</span>
              </span>
              <button type="button" className="replay-btn" onClick={replay}>
                重播演示
              </button>
            </div>
            <div className="ws-stream" ref={streamRef} aria-live="polite">
              <div className="msg you">
                给《托福·综合词汇》补一批校园生活主题的词，先看还缺哪些。
              </div>

              {showClarify && (
                <div className="msg ai">
                  <span className="tool-line">
                    <span className="tool-dot" aria-hidden="true" />
                    查询词本 · 托福·综合词汇
                  </span>
                  <p className="msg-body">
                    已有 32 个发布词条，还缺 8 个（含
                    deposit、vary、measure）。确认一项训练形式我就出方案：
                  </p>
                  <div className="mini-clarify">
                    <p>每个词出几道语境题？</p>
                    <div className="chip-row">
                      {QUESTION_CHOICES.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className="chip"
                          aria-pressed={pickedChoice === opt.value}
                          onClick={() => chooseOption(opt.value)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {showProposal && (
                <div className="msg ai">
                  方案已整理在右侧，确认后才会登记新词并创建批次。
                  <div className="msg-actions">
                    <button
                      type="button"
                      className="btn btn-accent btn-sm"
                      disabled={isConfirmed}
                      onClick={confirmPlan}
                    >
                      {isConfirmed ? '方案已确认' : '确认方案'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <aside className="ws-side" aria-label="方案与批次">
            <div className="ws-card">
              <div className="ws-card-h">
                <span>内容方案</span>
                <span className={planTag.cls}>{planTag.text}</span>
              </div>
              <dl className="ws-dl">
                <div>
                  <dt>词本</dt>
                  <dd>托福·综合词汇</dd>
                </div>
                <div>
                  <dt>主题</dt>
                  <dd>校园生活</dd>
                </div>
                <div>
                  <dt>词条</dt>
                  <dd lang="en">8 词（含 deposit）</dd>
                </div>
                <div>
                  <dt>每词</dt>
                  <dd>{planFormText}</dd>
                </div>
              </dl>
            </div>

            <div className="ws-card">
              <div className="ws-card-h">
                <span>后台批次</span>
                <span className={batchTag.cls}>{batchTag.text}</span>
              </div>
              <div className="batch-bar">
                <i style={{ width: batchProgress }} />
              </div>
              <p className="ws-batch-note">{batchNote}</p>
            </div>
          </aside>
        </div>
      </div>

      <div className="hero-foot-bar">
        <div className="hero-foot">
          <h1 className="hero-claim" aria-label={CLAIM_TEXT}>
            <span className="split-line" aria-hidden="true">
              {CLAIM_CHARS.map((item) => (
                <span key={item.id} className="split-char">
                  {item.char}
                </span>
              ))}
            </span>
          </h1>
          <a className="hero-jump" href="#review">
            审一条 ↓
          </a>
        </div>
      </div>
    </section>
  )
}
