import { type RefObject, useEffect } from 'react'

// 元素进入视口时加上 .is-in，播放一次进场动画。
// 返回是否启用：不支持 IntersectionObserver 时不启用，根节点不加 .fa-js，内容直接显示。
export function useReveal(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean
) {
  const active =
    enabled && typeof window !== 'undefined' && 'IntersectionObserver' in window

  useEffect(() => {
    const root = rootRef.current
    if (!active || !root) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-in')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    )
    root.querySelectorAll('[data-fx]').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [active, rootRef])

  return active
}
