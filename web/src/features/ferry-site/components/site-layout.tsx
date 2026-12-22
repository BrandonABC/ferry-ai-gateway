import { type ReactNode, useEffect, useRef } from 'react'

import '@/styles/ferry-site.css'

import { useReveal } from '../hooks/use-reveal'
import { SiteFooter } from './site-footer'
import { SiteNav } from './site-nav'

export type SitePage = 'home' | 'models' | 'legal'

const SITE_TITLE = 'Ferry AI · 海外顶级模型 API'

// 整个应用只在首次打开页面时处理一次：
// 刷新时回到页面顶部（并去掉地址里的 #锚点），从别处带 #锚点 打开时滚到对应版块。
// 站内跳转的滚动由路由自己处理（无锚点回顶部，有锚点滚到对应元素）。
let initialLoadHandled = false

function handleInitialLoad() {
  if (initialLoadHandled) return
  initialLoadHandled = true
  const entry = performance.getEntriesByType('navigation')[0] as
    | PerformanceNavigationTiming
    | undefined
  if (entry?.type === 'reload') {
    if (window.location.hash) {
      history.replaceState(
        history.state,
        '',
        window.location.pathname + window.location.search
      )
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
    return
  }
  const id = decodeURIComponent(window.location.hash.slice(1))
  if (id) {
    // 用 setTimeout 而不是 requestAnimationFrame：后台标签页里 rAF 会暂停，页面切回前台前不会滚动。
    setTimeout(() => {
      document
        .querySelector(`#${CSS.escape(id)}`)
        ?.scrollIntoView({ behavior: 'instant' })
    }, 0)
  }
}

export function SiteLayout(props: { page: SitePage; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null)
  // 模型页、协议页是查资料用的，不做滚动进场动画，内容直接显示。
  const revealOn = useReveal(rootRef, props.page === 'home')

  useEffect(() => {
    const html = document.documentElement
    const previousBehavior = html.style.scrollBehavior
    const previousRestoration = history.scrollRestoration
    const previousTitle = document.title
    html.style.scrollBehavior = 'smooth'
    history.scrollRestoration = 'manual'
    document.title = SITE_TITLE
    handleInitialLoad()
    return () => {
      html.style.scrollBehavior = previousBehavior
      history.scrollRestoration = previousRestoration
      document.title = previousTitle
    }
  }, [])

  return (
    <div
      ref={rootRef}
      className={revealOn ? 'fa fa-js' : 'fa'}
      data-page={props.page}
      lang='zh-CN'
    >
      <SiteNav />
      {props.children}
      <SiteFooter />
    </div>
  )
}
