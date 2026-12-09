import { useEffect, useRef, useState } from 'react'
import { H5_LINK, MINIPROGRAM_CODE, MINIPROGRAM_LINK, MINIPROGRAM_NAME } from '../content/site'
import { Footer } from '../shared/Footer'
import { ContextaMark } from '../shared/marks'

export function GetSection() {
  const [toast, setToast] = useState('')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(MINIPROGRAM_NAME)
      ok = true
    } catch {}
    setToast(ok ? '已复制，去微信搜索' : `复制失败，请手动搜索「${MINIPROGRAM_NAME}」`)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 2600)
  }

  return (
    <section className="get wrap" id="get" aria-labelledby="get-title">
      <h2 id="get-title">
        下一个词，
        <br />
        去微信里练。
      </h2>
      <div className="entry">
        <div>
          <p className="name">
            <small>WeChat mini program</small>
            {MINIPROGRAM_NAME}
          </p>
          <div className="acts">
            {MINIPROGRAM_CODE && (
              <img
                className="code"
                src={MINIPROGRAM_CODE}
                width={132}
                height={132}
                alt={`${MINIPROGRAM_NAME} 小程序码`}
              />
            )}
            {MINIPROGRAM_LINK && (
              <a className="btn only-touch" href={MINIPROGRAM_LINK}>
                打开小程序
              </a>
            )}
            <button type="button" className={MINIPROGRAM_LINK ? 'btn line' : 'btn'} onClick={copy}>
              复制名称
            </button>
          </div>
          <p className="toast" role="status" aria-live="polite">
            {toast}
          </p>
        </div>
        <div className={H5_LINK ? undefined : 'off'}>
          <p className="name">
            <small>Web</small>
            网页版
          </p>
          {H5_LINK ? (
            <a className="btn line" href={H5_LINK}>
              打开网页版
            </a>
          ) : (
            <span>敬请期待</span>
          )}
        </div>
      </div>
      <p className="made">
        每一条内容都经人工审核后发布，由 <a href="/studio/">Edition Loom</a> 生产。
      </p>
      <Footer
        brand={
          <>
            <ContextaMark />
            Contexta
          </>
        }
      >
        <a href="/studio/">Edition Loom</a>
      </Footer>
    </section>
  )
}
