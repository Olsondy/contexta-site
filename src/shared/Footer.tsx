import type { ReactNode } from 'react'

export const BEIAN = '粤ICP备2026122136号'

type Props = { brand: ReactNode; brandHref?: string; children?: ReactNode; className?: string }

export function Footer({ brand, brandHref = '#top', children, className }: Props) {
  return (
    <footer className={className ? `foot ${className}` : 'foot'}>
      <a className="brand" href={brandHref}>
        {brand}
      </a>
      <nav aria-label="页脚">
        {children}
        <span>© 2026 Contexta</span>
        <a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">
          {BEIAN}
        </a>
      </nav>
    </footer>
  )
}
