import { useCallback, useEffect, useRef, useState } from 'react'
import loomMark from '../assets/edition-loom-mark.webp'
import { STUDIO_ADMIN_URL } from '../content/site'
import { ThemeToggle } from '../shared/ThemeToggle'
import { TopBar } from '../shared/TopBar'
import { BoundaryEntry } from './BoundaryEntry'
import {
  type AuditEntry,
  INITIAL_AUDIT_LOGS,
  INITIAL_REVIEW_STATE,
  type ReviewMap,
  type ReviewWord,
} from './data'
import { mountStudioMotion } from './motion'
import { ReviewDesk } from './ReviewDesk'
import { Workflow } from './Workflow'
import { WorkspaceHero } from './WorkspaceHero'

function formatNow() {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

export function App() {
  const [reviewState, setReviewState] = useState<ReviewMap>(INITIAL_REVIEW_STATE)
  const [auditLogs, setAuditLogs] = useState<readonly AuditEntry[]>(INITIAL_AUDIT_LOGS)
  const nextAuditIdRef = useRef(INITIAL_AUDIT_LOGS.length + 1)

  useEffect(() => mountStudioMotion(), [])

  const pushAudit = useCallback((action: string, detail: string) => {
    const id = nextAuditIdRef.current
    nextAuditIdRef.current += 1
    setAuditLogs((prev) => [{ id, time: formatNow(), action, detail }, ...prev])
  }, [])

  const handleApprove = useCallback(
    (word: ReviewWord) => {
      setReviewState((prev) => {
        const current = prev[word]
        pushAudit('批准', `${word} v${current.version}`)
        return { ...prev, [word]: { ...current, status: 'ok' } }
      })
    },
    [pushAudit],
  )

  const handleSendBack = useCallback(
    (word: ReviewWord, reason: string) => {
      setReviewState((prev) => {
        const current = prev[word]
        pushAudit('退回草稿', `${word} v${current.version}（${reason}）`)
        return { ...prev, [word]: { ...current, status: 'back', reason } }
      })
    },
    [pushAudit],
  )

  const handleRegenerate = useCallback(
    (word: ReviewWord) => {
      setReviewState((prev) => {
        const current = prev[word]
        const nextVersion = current.version + 1
        pushAudit('带说明重新生成', `${word} → 草稿 v${nextVersion}`)
        return { ...prev, [word]: { ...current, version: nextVersion, status: 'wait' } }
      })
    },
    [pushAudit],
  )

  return (
    <>
      <TopBar
        className="stu-top"
        id="topbar"
        label="Edition Loom 首页"
        brand={
          <>
            <img className="loom-mark" src={loomMark} alt="" width={26} height={26} />
            <span>Edition Loom</span>
          </>
        }
        actions={
          <>
            <ThemeToggle />
            <a className="btn btn-accent" href={STUDIO_ADMIN_URL}>
              进入管理端
            </a>
          </>
        }
        extra={<div className="scroll-progress" data-scroll-progress aria-hidden="true" />}
      >
        <a href="#review">审一条</a>
        <a href="#flow">五步流程</a>
        <a href="#bound">权责边界</a>
        <a className="ctx-link" href="/">
          Contexta
        </a>
      </TopBar>

      <main id="top">
        <WorkspaceHero />
        <ReviewDesk
          reviewState={reviewState}
          onApprove={handleApprove}
          onSendBack={handleSendBack}
          onRegenerate={handleRegenerate}
        />
        <Workflow reviewState={reviewState} auditLogs={auditLogs} onPushAudit={pushAudit} />
        <BoundaryEntry />
      </main>
    </>
  )
}
