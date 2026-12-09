import { type ReactNode, useEffect, useState } from 'react'

type Props = { brand: ReactNode; label: string; children: ReactNode }

export function TopBar({ brand, label, children }: Props) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 24)
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header className={scrolled ? 'top scrolled' : 'top'}>
      <div className="wrap">
        <a className="brand" href="#top" aria-label={label}>
          {brand}
        </a>
        <nav className="nav" aria-label="主导航">
          {children}
        </nav>
      </div>
    </header>
  )
}
