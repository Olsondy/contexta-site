import { H5_LINK } from '../content/site'
import { ContextaMark } from '../shared/marks'
import { ThemeToggle } from '../shared/ThemeToggle'
import { TopBar } from '../shared/TopBar'
import { Film } from './Film'
import { GetSection } from './GetSection'
import { LensHero } from './LensHero'
import { Loop } from './Loop'
import { SameWord } from './SameWord'
import { TryQuiz } from './TryQuiz'

export function App() {
  return (
    <>
      <TopBar
        label="Contexta 首页"
        brand={
          <>
            <ContextaMark />
            Contexta
          </>
        }
      >
        <a className="hide-sm" href="#try">
          试一题
        </a>
        <a className="hide-sm" href="/studio/">
          Edition Loom
        </a>
        {H5_LINK ? (
          <a className="hide-sm" href={H5_LINK}>
            网页版
          </a>
        ) : (
          <span className="soon hide-sm" aria-disabled="true">
            网页版<small>敬请期待</small>
          </span>
        )}
        <ThemeToggle />
        <a className="go" href="#get">
          打开小程序
          <svg viewBox="0 0 16 10" aria-hidden="true">
            <path d="M1 5h13M10 1l4 4-4 4" />
          </svg>
        </a>
      </TopBar>
      <main>
        <LensHero />
        <SameWord />
        <TryQuiz />
        <Loop />
        <Film />
        <GetSection />
      </main>
    </>
  )
}
