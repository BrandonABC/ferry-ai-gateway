import type { CSSProperties } from 'react'

// 滚动进场效果名，对应 styles/ferry-site.css 里的 [data-fx="..."] 规则。
export type RevealEffect =
  | 'eyebrow'
  | 'mask'
  | 'rise'
  | 'line'
  | 'slide-left'
  | 'slide-right'
  | 'from-left'
  | 'from-right'
  | 'flip'
  | 'fade'
  | 'track'
  | 'pop'

// 给元素标上进场效果和延迟（毫秒），由 useReveal 在元素进入视口时播放。
export function reveal(effect: RevealEffect, delayMs = 0) {
  return {
    'data-fx': effect,
    style: { '--fa-delay': `${delayMs}ms` } as CSSProperties,
  }
}
