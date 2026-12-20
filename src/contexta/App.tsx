import { useEffect } from 'react'
import { H5_LINK } from '../content/site'
import { ContextaMark } from '../shared/marks'
import { ThemeToggle } from '../shared/ThemeToggle'
import { TopBar } from '../shared/TopBar'
import { Editorial } from './Editorial'
import { Film } from './Film'
import { GetSection } from './GetSection'
import { Loop } from './Loop'
import { mountContextaMotion } from './motion'
import { TryQuiz } from './TryQuiz'

export function App() {
  useEffect(() => mountContextaMotion(), [])

  return (
    <>
      <TopBar
        className="ctx-top"
        id="topbar"
        label="Contexta 首页"
        brandHref="/"
        brand={
          <>
            <ContextaMark />
            <span>Contexta</span>
            <span className="brand-sep" aria-hidden="true">
              |
            </span>
            <span className="brand-cn">语境助手</span>
          </>
        }
        actions={
          <>
            {H5_LINK ? (
              <a className="h5-link" href={H5_LINK}>
                打开网页版
              </a>
            ) : (
              <span className="h5-soon" aria-disabled="true">
                网页版<em>敬请期待</em>
              </span>
            )}
            <ThemeToggle />
            <a className="btn btn-accent top-cta" href="#entry">
              打开小程序
            </a>
          </>
        }
        extra={<div className="scroll-progress" data-scroll-progress aria-hidden="true" />}
      >
        <a href="#try">试一题</a>
        <a href="#loop">怎么练</a>
        <a className="studio-link" href="/studio/">
          Edition Loom
        </a>
      </TopBar>
      <main id="top">
        <Film />
        <TryQuiz />
        <Loop />
        <Editorial />
        <GetSection />
      </main>
    </>
  )
}
