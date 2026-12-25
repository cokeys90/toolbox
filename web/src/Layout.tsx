import type { ComponentProps, ReactNode } from 'react'
import { config } from './config'

// 글 위주 페이지는 760px, 카드 격자(허브)는 wide 로 1120px
const width = (wide?: boolean) => `mx-auto px-5 ${wide ? 'max-w-[1120px]' : 'max-w-[760px]'}`

type NavItem = { href: string; label: string; current?: boolean }

export function Layout(p: { nav: NavItem[]; wide?: boolean; children: ReactNode }) {
  const { nav, children } = p
  const container = width(p.wide)
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className={`${container} flex items-center justify-between gap-3 py-3.5`}>
          <a className="text-lg font-extrabold tracking-tight text-fg no-underline" href="/">
            {config.site.title}
          </a>
          <nav className="flex gap-4 text-sm">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={n.current ? 'page' : undefined}
                className="text-muted no-underline hover:text-fg aria-[current=page]:text-fg"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className={`${container} pt-10 pb-20`}>{children}</main>
    </>
  )
}

/** 링크. 다른 사이트로 가면 새 창으로 엶 */
export function Link({ href, children, ...rest }: ComponentProps<'a'> & { href: string }) {
  const outside = /^https?:/.test(href)
  return (
    <a href={href} {...(outside && { target: '_blank', rel: 'noopener' })} {...rest}>
      {children}
      {outside && <span className="sr-only"> (새 창)</span>}
    </a>
  )
}

export function Footer({ children }: { children: ReactNode }) {
  return (
    <div className="mt-14 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-line pt-5 text-sm text-faint [&_a]:break-all">
      {children}
    </div>
  )
}

export function Mail() {
  return <a href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a>
}
