import { Link } from '@tanstack/react-router'

import { SectionLink } from './section-link'

// 官网页面不渲染 new-api 自带页脚，这里保留 AGPLv3 §7(b) 要求的署名与原项目链接，不要删除。
export function SiteFooter() {
  return (
    <footer className='fa-foot'>
      <div className='fa-wrap'>
        <div className='fa-foot-top'>
          <div className='fa-foot-brand'>
            <Link className='fa-foot-name' to='/'>
              Ferry AI
            </Link>
            <p>海外顶级模型 · 一站式 API 服务</p>
          </div>
          <nav className='fa-foot-cols' aria-label='页脚导航'>
            <div className='fa-foot-col'>
              <div className='fa-foot-head'>产品</div>
              <SectionLink to='/' hash='why'>
                优势
              </SectionLink>
              <Link to='/ai-models'>模型</Link>
              <SectionLink to='/' hash='start'>
                接入
              </SectionLink>
              <SectionLink to='/' hash='faq'>
                常见问题
              </SectionLink>
            </div>
            <div className='fa-foot-col'>
              <div className='fa-foot-head'>开始使用</div>
              <SectionLink to='/' hash='contact'>
                申请试用
              </SectionLink>
              <Link to='/sign-in'>登录控制台</Link>
            </div>
            <div className='fa-foot-col'>
              <div className='fa-foot-head'>条款</div>
              <Link to='/terms'>用户协议</Link>
              <Link to='/privacy'>隐私政策</Link>
            </div>
          </nav>
        </div>
        <div className='fa-foot-bottom'>
          <span>© Ferry AI · 【待填：公司名称 / ICP 备案号】</span>
          <span className='fa-foot-credit'>
            Frontend design and development by New API contributors.{' '}
            <a
              href='https://github.com/QuantumNous/new-api'
              target='_blank'
              rel='noopener noreferrer'
            >
              github.com/QuantumNous/new-api
            </a>
          </span>
        </div>
      </div>
    </footer>
  )
}
