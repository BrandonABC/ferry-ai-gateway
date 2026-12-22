import { Link } from '@tanstack/react-router'

import { reveal } from '../lib/reveal'
import { CONTACT_EMAIL, CONTACT_LINE } from '../lib/site-config'
import { SectionLink } from './section-link'

// 结尾联系区（首页与模型页共用）：标题字距收紧、说明上浮、按钮弹出、联系方式淡入。
// 模型页不开进场动画，这些标记不会生效。
export function FinalCta(props: { variant: 'home' | 'models' }) {
  const isHome = props.variant === 'home'
  return (
    <section className='fa-final' id={isHome ? 'contact' : undefined}>
      <div className='fa-wrap'>
        <h2 className='fa-h2' {...reveal('track')}>
          {isHome
            ? '现在开始，用 Ferry 接入顶级模型'
            : '需要报价，或想接入其他模型'}
        </h2>
        <p className='fa-lead' {...reveal('rise', 250)}>
          {isHome
            ? '留下需求，我们会在一个工作日内联系你，开通试用额度。'
            : '告诉我们你的模型、用量和场景，一个工作日内给出报价并开通试用。'}
        </p>
        <div className='fa-hero-cta' {...reveal('pop', 450)}>
          <a className='fa-btn fa-btn-solid' href={`mailto:${CONTACT_EMAIL}`}>
            联系商务 <span className='fa-arr'>→</span>
          </a>
          {isHome ? (
            <Link className='fa-btn fa-btn-ghost' to='/ai-models'>
              查看模型
            </Link>
          ) : (
            <SectionLink className='fa-btn fa-btn-ghost' to='/' hash='start'>
              查看接入流程
            </SectionLink>
          )}
        </div>
        <p className='fa-contact' {...reveal('fade', 600)}>
          {CONTACT_LINE}
        </p>
      </div>
    </section>
  )
}
