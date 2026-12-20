import { type ReactNode, useEffect, useState } from 'react'

type Props = {
  brand: ReactNode
  label: string
  brandHref?: string
  children: ReactNode
  actions?: ReactNode
  extra?: ReactNode
  className?: string
  id?: string
}

export function TopBar({
  brand,
  label,
  brandHref = '#top',
  children,
  actions,
  extra,
  className,
  id,
}: Props) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 36)
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])
  const cls = ['top', scrolled ? 'scrolled' : '', className ?? ''].filter(Boolean).join(' ')
  return (
    <header className={cls} id={id}>
      <div className="wrap">
        <a className="brand" href={brandHref} aria-label={label}>
          {brand}
        </a>
        <nav className="nav" aria-label="主导航">
          {children}
        </nav>
        {actions && <div className="top-actions">{actions}</div>}
      </div>
      {extra}
    </header>
  )
}
