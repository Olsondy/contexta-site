import type { ReactNode } from 'react'

export const BEIAN = '粤ICP备2026122136号'

type Props = { brand: ReactNode; children: ReactNode; className?: string }

export function Footer({ brand, children, className }: Props) {
  return (
    <footer className={className ? `foot ${className}` : 'foot'}>
      <a className="brand" href="#top">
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
