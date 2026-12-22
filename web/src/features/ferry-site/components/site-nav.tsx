import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { useAuthStore } from '@/stores/auth-store'

import {
  defineFerryMark,
  type FerryMarkHandle,
} from '../lib/ferry-mark-element'
import { SectionLink } from './section-link'

defineFerryMark()

declare module 'react' {
  // oxlint-disable-next-line typescript/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'ferry-mark': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      >
    }
  }
}

const SECTION_LINKS = [
  { hash: 'why', label: '优势' },
  { hash: 'start', label: '接入' },
  { hash: 'faq', label: '常见问题' },
] as const

function NavLinks(props: { onNavigate?: () => void }) {
  return (
    <>
      <SectionLink
        to='/'
        hash={SECTION_LINKS[0].hash}
        onClick={props.onNavigate}
      >
        {SECTION_LINKS[0].label}
      </SectionLink>
      <Link to='/ai-models' data-nav='models' onClick={props.onNavigate}>
        模型
      </Link>
      {SECTION_LINKS.slice(1).map((link) => (
        <SectionLink
          key={link.hash}
          to='/'
          hash={link.hash}
          onClick={props.onNavigate}
        >
          {link.label}
        </SectionLink>
      ))}
    </>
  )
}

export function SiteNav() {
  const isSignedIn = useAuthStore((s) => !!s.auth.user)
  const [scrolled, setScrolled] = useState(false)
  const menuRef = useRef<HTMLDetailsElement>(null)
  const markRef = useRef<FerryMarkHandle>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const closeMenu = () => menuRef.current?.removeAttribute('open')

  return (
    <header className={scrolled ? 'fa-nav is-scrolled' : 'fa-nav'}>
      <div className='fa-wrap'>
        <div className='fa-nav-bar'>
          <div
            className='fa-brand'
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') markRef.current?.play?.()
            }}
          >
            <ferry-mark ref={markRef} className='fa-brand-mark' />
            <Link className='fa-brand-name' to='/' aria-label='Ferry AI 首页'>
              Ferry AI
            </Link>
          </div>
          <nav className='fa-nav-links' aria-label='主导航'>
            <NavLinks />
          </nav>
          <div className='fa-nav-cta'>
            {isSignedIn ? (
              <Link className='fa-nav-login' to='/dashboard'>
                控制台
              </Link>
            ) : (
              <Link className='fa-nav-login' to='/sign-in'>
                登录
              </Link>
            )}
            <SectionLink className='fa-nav-demo' to='/' hash='contact'>
              申请试用
            </SectionLink>
            <details className='fa-menu' ref={menuRef}>
              <summary aria-label='打开菜单'>
                <span />
                <span />
              </summary>
              <div className='fa-menu-panel'>
                <NavLinks onNavigate={closeMenu} />
                {isSignedIn ? (
                  <Link to='/dashboard' onClick={closeMenu}>
                    进入控制台
                  </Link>
                ) : (
                  <Link to='/sign-in' onClick={closeMenu}>
                    登录控制台
                  </Link>
                )}
              </div>
            </details>
          </div>
        </div>
      </div>
    </header>
  )
}
