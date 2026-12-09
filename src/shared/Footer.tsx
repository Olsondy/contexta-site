import type { ReactNode } from 'react'

export const BEIAN = '粤ICP备2026122136号'

type Props = { brand: ReactNode; children: ReactNode }

export function Footer({ brand, children }: Props) {
  return (
    <footer className="foot">
      <a className="brand" href="#top">
        {brand}
      </a>
      <nav aria-label="页脚">
        {children}
        <span>© 2026 Contexta</span>
        <a href="https://beian.miit.gov.cn/">{BEIAN}</a>
      </nav>
    </footer>
  )
}
