import { MINIPROGRAM_NAME } from '../content/site'
import { useCopyMiniprogramName } from '../shared/useCopyMiniprogramName'

export function CopyName() {
  const { copyName, feedback } = useCopyMiniprogramName()

  return (
    <div className="home-copy">
      <button type="button" className="home-primary" onClick={copyName}>
        复制「{MINIPROGRAM_NAME}」
      </button>
      <div className="home-copy-feedback" role="status" aria-live="polite">
        {feedback}
      </div>
    </div>
  )
}
