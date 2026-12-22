import { Link } from '@tanstack/react-router'

// 官网页面不渲染 new-api 自带页脚，这里保留 AGPLv3 §7(b) 要求的署名与原项目链接，不要删除。
export function SiteFooter() {
  return (
    <footer className='fa-foot'>
      <div className='fa-wrap fa-foot-row'>
        <span>© Ferry AI · 【待填：公司名称 / ICP 备案号】</span>
        <span className='fa-foot-links'>
          <Link to='/terms'>用户协议</Link>
          <Link to='/privacy'>隐私政策</Link>
          <span>
            Frontend design and development by New API contributors.{' '}
            <a
              href='https://github.com/QuantumNous/new-api'
              target='_blank'
              rel='noopener noreferrer'
            >
              github.com/QuantumNous/new-api
            </a>
          </span>
        </span>
      </div>
    </footer>
  )
}
