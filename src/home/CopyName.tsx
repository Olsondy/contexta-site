import { MINIPROGRAM_NAME } from '../content/site'
import { useCopyMiniprogramName } from '../shared/useCopyMiniprogramName'

// Labels share one grid cell so the button keeps its width when the label swaps;
// the full feedback sentence goes to screen readers only, so nothing below the button moves.
export function CopyName() {
  const { copyName, feedback, status } = useCopyMiniprogramName()

  return (
    <div className="home-copy">
      <button type="button" className="home-primary" data-status={status} onClick={copyName}>
        <span className="home-primary-label" aria-hidden={status !== 'idle'}>
          复制「语境助手」
        </span>
        <span className="home-primary-label" aria-hidden={status !== 'ok'}>
          已复制，去微信搜索
        </span>
        {status === 'fail' && (
          <span className="home-primary-label">微信搜索「{MINIPROGRAM_NAME}」</span>
        )}
      </button>
      <span className="home-sr" role="status" aria-live="polite">
        {feedback}
      </span>
    </div>
  )
}
