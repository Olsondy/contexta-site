import { Fragment, useEffect, useRef, useState } from 'react'
import { H5_LINK, MINIPROGRAM_CODE, MINIPROGRAM_LINK, MINIPROGRAM_NAME } from '../content/site'
import { Footer } from '../shared/Footer'
import { ContextaMark } from '../shared/marks'

const CALLBACK_WORDS: ReadonlyArray<{ id: string; text: string; target?: boolean }> = [
  { id: 'look', text: 'Look' },
  { id: 'at', text: 'at' },
  { id: 'the-1', text: 'the' },
  { id: 'pale', text: 'pale' },
  { id: 'deposit', text: 'deposit', target: true },
  { id: 'beside', text: 'beside' },
  { id: 'the-2', text: 'the' },
  { id: 'river', text: 'river.' },
]

export function GetSection() {
  const [feedback, setFeedback] = useState('')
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
    clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setFeedback(''), 3200)
  }

  return (
    <>
      <section className="band" id="entry" aria-labelledby="entry-callback">
        <div className="wrap">
          <p className="callback-quote" id="entry-callback" lang="en">
            {CALLBACK_WORDS.map((word, idx) => (
              <Fragment key={word.id}>
                {idx > 0 && ' '}
                <span className={word.target ? 'cw deposit-word' : 'cw'}>{word.text}</span>
              </Fragment>
            ))}
          </p>
          <p className="callback-sub">再看到老师这句话——这一次，认出来了。</p>

          <div className="entry-grid">
            <div className="entry-col">
              <div className="entry-label">微信小程序</div>
              <p className="mp-name">语境助手</p>
              <div className={MINIPROGRAM_LINK ? 'entry-acts has-mp-link' : 'entry-acts'}>
                {MINIPROGRAM_CODE && (
                  <img
                    className="mp-code"
                    src={MINIPROGRAM_CODE}
                    width={132}
                    height={132}
                    loading="lazy"
                    decoding="async"
                    alt={`${MINIPROGRAM_NAME} 小程序码`}
                  />
                )}
                {MINIPROGRAM_LINK && (
                  <a className="btn btn-accent only-touch" href={MINIPROGRAM_LINK}>
                    打开小程序
                  </a>
                )}
                <button type="button" className="btn btn-accent copy-mp-btn" onClick={copyName}>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  复制完整名称，去微信搜索
                </button>
                <a className="btn btn-line" href="#top">
                  重看 60s 宣传片
                </a>
              </div>
              <div className="copy-feedback" role="status" aria-live="polite">
                {feedback}
              </div>
            </div>

            <div className="entry-col">
              <div className={H5_LINK ? 'entry-label' : 'entry-label muted'}>网页版</div>
              {H5_LINK ? (
                <>
                  <p className="mp-name">浏览器即开即练</p>
                  <div className="entry-acts">
                    <a className="btn btn-line" href={H5_LINK}>
                      打开网页版
                    </a>
                  </div>
                  <p className="entry-desc">
                    支持手机号登录；在小程序内绑定过同一个手机号的用户，登录网页版后进入同一个账户，学习数据共享。
                  </p>
                </>
              ) : (
                <>
                  <p className="mp-name muted">敬请期待</p>
                  <p className="entry-desc">
                    网页版上线后支持手机号登录；在小程序内绑定过同一个手机号的用户，登录网页版后进入同一个账户，学习数据共享。
                  </p>
                </>
              )}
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
                <ContextaMark />
                <span>Contexta｜语境助手</span>
              </>
            }
          >
            <a href="/studio/">Edition Loom</a>
          </Footer>
        </div>
      </div>
    </>
  )
}
