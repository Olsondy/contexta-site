import { useEffect } from 'react'
import { H5_LINK } from '../content/site'
import { Footer } from '../shared/Footer'
import { ContextaMark } from '../shared/marks'
import { ThemeToggle } from '../shared/ThemeToggle'
import { TopBar } from '../shared/TopBar'
import { Hero } from './Hero'
import { mountHomeMotion } from './page-motion'
import { Sections } from './Sections'

function WebEntry() {
  return H5_LINK ? (
    <a href={H5_LINK}>打开网页版</a>
  ) : (
    <span className="home-web-soon" aria-disabled="true">
      网页版 · 敬请期待
    </span>
  )
}

export function App() {
  useEffect(() => mountHomeMotion(), [])

  return (
    <div className="home-shell">
      <TopBar
        className="home-top"
        label="Contexta 首页"
        brand={
          <>
            <ContextaMark />
            <span>
              Contexta<span className="home-brand-cn">｜语境助手</span>
            </span>
          </>
        }
        actions={<ThemeToggle />}
        extra={<div className="scroll-progress" data-scroll-progress aria-hidden="true" />}
      >
        <a className="home-learn-nav" href="/learn/">
          语境助手
        </a>
        <a className="home-studio-nav" href="/studio/">
          Edition Loom ↗
        </a>
        <WebEntry />
      </TopBar>
      <main id="top">
        <Hero />
        <Sections />
      </main>
      <div className="home-footer-wrap">
        <Footer
          className="home-footer"
          brand={
            <>
              <ContextaMark />
              <span>Contexta · mycontexta.com</span>
            </>
          }
        >
          <a href="/learn/">语境助手</a>
          <a href="/studio/">Edition Loom</a>
          <WebEntry />
        </Footer>
      </div>
    </div>
  )
}
