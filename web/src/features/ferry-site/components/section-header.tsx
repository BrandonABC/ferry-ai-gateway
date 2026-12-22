import type { ReactNode } from 'react'

import { reveal } from '../lib/reveal'

// 各版块统一的标题区：小标题横线伸出 + 大标题遮罩上滑 + 说明上浮。
export function SectionHeader(props: {
  eyebrow: string
  title: ReactNode
  lead?: ReactNode
}) {
  return (
    <>
      <div className='fa-eyebrow' {...reveal('eyebrow')}>
        {props.eyebrow}
      </div>
      <h2 className='fa-h2' {...reveal('mask', 120)}>
        {props.title}
      </h2>
      {props.lead ? (
        <p className='fa-lead' {...reveal('rise', 260)}>
          {props.lead}
        </p>
      ) : null}
    </>
  )
}
