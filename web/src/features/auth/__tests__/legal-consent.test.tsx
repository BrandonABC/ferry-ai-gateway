import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { TermsFooter } from '../components/terms-footer'
import { UserAuthForm } from '../sign-in/components/user-auth-form'
import { SignUp } from '../sign-up'
import type { SystemStatus } from '../types'

// Ferry AI 的协议页面是官网的 /terms 和 /privacy，是否显示不看后台的协议设置。
const statusWithoutLegalSettings: SystemStatus = {
  register_enabled: true,
  password_register_enabled: true,
  password_login_enabled: true,
  email_verification: false,
  user_agreement_enabled: false,
  privacy_policy_enabled: false,
}

async function renderAuthPage(page: () => React.ReactNode) {
  const client = new QueryClient()
  client.setQueryData(STATUS_QUERY_KEY, statusWithoutLegalSettings)
  const router = createRouter({
    routeTree: createRootRoute({ component: page }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  await screen.findByRole('textbox', { name: /email|username/i })
}

it('requires agreeing to the site terms before creating an account', async () => {
  await renderAuthPage(SignUp)
  const createAccount = screen.getByRole('button', { name: 'Create account' })
  expect(createAccount).toBeDisabled()

  await userEvent.setup().click(screen.getByRole('checkbox'))

  expect(createAccount).toBeEnabled()
})

it('links the sign-up consent to the site terms and privacy pages', async () => {
  await renderAuthPage(SignUp)
  const consent = screen.getByText(/I have read and agree to the/)

  expect(
    within(consent).getByRole('link', { name: 'User Agreement' })
  ).toHaveAttribute('href', '/terms')
  expect(
    within(consent).getByRole('link', { name: 'Privacy Policy' })
  ).toHaveAttribute('href', '/privacy')
})

// 登录页的路由搜索参数在测试里没有，这里直接渲染登录表单和页面底部的协议说明。
function SignInBody() {
  return (
    <>
      <UserAuthForm />
      <TermsFooter variant='sign-in' />
    </>
  )
}

it('signs in without a consent checkbox and links the site terms below', async () => {
  await renderAuthPage(SignInBody)

  expect(screen.queryByRole('checkbox')).toBeNull()
  const footer = screen.getByText(/By clicking sign in, you agree to our/)
  expect(
    within(footer).getByRole('link', { name: 'User Agreement' })
  ).toHaveAttribute('href', '/terms')
  expect(
    within(footer).getByRole('link', { name: 'Privacy Policy' })
  ).toHaveAttribute('href', '/privacy')
})
