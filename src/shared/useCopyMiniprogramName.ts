import { useEffect, useRef, useState } from 'react'
import { MINIPROGRAM_NAME } from '../content/site'

export function useCopyMiniprogramName() {
  const [feedback, setFeedback] = useState('')
  const [status, setStatus] = useState<'idle' | 'ok' | 'fail'>('idle')
  const timerRef = useRef(0)
  useEffect(() => () => clearTimeout(timerRef.current), [])

  const copyName = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(MINIPROGRAM_NAME)
      ok = true
    } catch {}
    setFeedback(
      ok
        ? `已复制「${MINIPROGRAM_NAME}」，打开微信搜索即可进入。`
        : `请手动复制完整登记名：${MINIPROGRAM_NAME}`,
    )
    setStatus(ok ? 'ok' : 'fail')
    clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      setFeedback('')
      setStatus('idle')
    }, 3200)
  }

  return { copyName, feedback, status }
}
