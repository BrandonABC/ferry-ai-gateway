import { Link, useLocation } from '@tanstack/react-router'
import type { MouseEvent, ReactNode } from 'react'

type SectionPath = '/' | '/terms' | '/privacy'

// 指向某个页面内版块（#锚点）的链接。
// 跨页面跳转时由路由滚到对应版块；已经在目标页面时路由只改地址不滚动，这里补上滚动。
export function SectionLink(props: {
  to: SectionPath
  hash: string
  className?: string
  onClick?: () => void
  children: ReactNode
}) {
  const pathname = useLocation({ select: (location) => location.pathname })

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    props.onClick?.()
    if (pathname !== props.to || event.defaultPrevented) return
    setTimeout(() => {
      document
        .querySelector(`#${CSS.escape(props.hash)}`)
        ?.scrollIntoView({ block: 'start' })
    }, 0)
  }

  return (
    <Link
      to={props.to}
      hash={props.hash}
      className={props.className}
      onClick={handleClick}
    >
      {props.children}
    </Link>
  )
}
