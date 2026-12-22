import { renderHook } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { useAuthStore } from '@/stores/auth-store'

import { useTopNavLinks } from '../use-top-nav-links'

// Ferry AI 的顶部导航写在代码里：首页、控制台、模型广场，模型广场登录后可见。
afterEach(() => {
  useAuthStore.getState().auth.setUser(null)
})

it('shows only home, console and a login-gated model square to guests', () => {
  const { result } = renderHook(() => useTopNavLinks())

  expect(result.current).toEqual([
    { title: 'Home', href: '/' },
    { title: 'Console', href: '/dashboard' },
    { title: 'Model Square', href: '/pricing', requiresAuth: true },
  ])
})

it('opens the model square directly for a signed-in user', () => {
  useAuthStore.getState().auth.setUser({ id: 1, username: 'member', role: 1 })

  const { result } = renderHook(() => useTopNavLinks())

  expect(result.current.find((link) => link.href === '/pricing')).toEqual({
    title: 'Model Square',
    href: '/pricing',
    requiresAuth: false,
  })
})
