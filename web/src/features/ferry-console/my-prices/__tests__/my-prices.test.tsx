/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { getPricing } from '@/features/pricing/api'
import type { PricingData, PricingModel } from '@/features/pricing/types'
import { useAuthStore } from '@/stores/auth-store'

import { MyPrices } from '..'
import { selectAccountModels } from '../select-account-models'

vi.mock('@/features/pricing/api', () => ({ getPricing: vi.fn() }))
vi.mock('@/hooks/use-status', () => ({ useStatus: () => ({ status: {} }) }))

function pricingModel(overrides: Partial<PricingModel>): PricingModel {
  return {
    id: 1,
    model_name: 'model',
    quota_type: 0,
    model_ratio: 1,
    completion_ratio: 4,
    cache_ratio: 0.1,
    enable_groups: ['default'],
    ...overrides,
  }
}

const pricing: PricingData = {
  success: true,
  data: [
    pricingModel({
      id: 1,
      model_name: 'gpt-b',
      enable_groups: ['default', 'partner'],
    }),
    pricingModel({ id: 2, model_name: 'gpt-a', enable_groups: ['partner'] }),
    pricingModel({
      id: 3,
      model_name: 'gpt-internal',
      enable_groups: ['default'],
    }),
  ],
  vendors: [],
  group_ratio: { default: 1, partner: 0.5 },
  usable_group: { partner: { desc: 'Partner', ratio: 0.5 } },
  supported_endpoint: {},
  auto_groups: [],
}

function Wrapper(props: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return (
    <QueryClientProvider client={client}>{props.children}</QueryClientProvider>
  )
}

describe('selectAccountModels', () => {
  test('keeps the models of the account group, filtered by name and sorted', () => {
    expect(
      selectAccountModels(pricing.data, 'partner', '').map((m) => m.model_name)
    ).toEqual(['gpt-a', 'gpt-b'])
    expect(
      selectAccountModels(pricing.data, 'partner', ' B ').map(
        (m) => m.model_name
      )
    ).toEqual(['gpt-b'])
    expect(
      selectAccountModels(pricing.data, 'default', '').map((m) => m.model_name)
    ).toEqual(['gpt-b', 'gpt-internal'])
  })
})

describe('MyPrices', () => {
  beforeEach(() => {
    vi.mocked(getPricing).mockResolvedValue(pricing)
    useAuthStore
      .getState()
      .auth.setUser({ id: 7, username: 'partner', role: 1, group: 'partner' })
  })

  afterEach(() => {
    cleanup()
    useAuthStore.getState().auth.reset()
  })

  test('lists only the models of the account group at that group price', async () => {
    render(<MyPrices />, { wrapper: Wrapper })

    const rowA = (await screen.findByText('gpt-a')).closest('tr')
    const rowB = screen.getByText('gpt-b').closest('tr')
    expect(screen.queryByText('gpt-internal')).not.toBeInTheDocument()
    expect(rowA).not.toBeNull()
    expect(rowB).not.toBeNull()

    // model_ratio 1 is 2 USD per 1M input tokens; the partner group pays half.
    for (const row of [rowA, rowB]) {
      const cells = within(row as HTMLElement)
      expect(cells.getByTitle('1')).toBeInTheDocument()
      expect(cells.getByTitle('4')).toBeInTheDocument()
      expect(cells.getByText('0.1')).toBeInTheDocument()
    }
  })

  test('says so when the account group has no models', async () => {
    useAuthStore
      .getState()
      .auth.setUser({ id: 8, username: 'new', role: 1, group: 'nobody' })
    render(<MyPrices />, { wrapper: Wrapper })

    expect(
      await screen.findByText('No models are available to your account yet.')
    ).toBeInTheDocument()
  })
})
