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
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'

import type { SettlementReport } from '../settlement-config'
import { SettlementPanel } from '../settlement-panel'

const row = {
  requests: 0,
  prompt_tokens: 0,
  output_tokens: 0,
  downstream_usd: 0,
  official_usd: 0,
  upstream_usd: 0,
  margin_usd: 0,
}

function report(): SettlementReport {
  return {
    discount_configured: false,
    upstream_discount: 1,
    unconfigured_channels: 1,
    total: {
      ...row,
      name: 'total',
      requests: 3,
      downstream_usd: 9.6,
      upstream_usd: 5.8,
      margin_usd: 3.8,
    },
    payable_by_currency: { USD: 3, CNY: 20.16 },
    by_user: [],
    by_model: [],
    by_channel: [
      {
        ...row,
        name: 'line-a',
        channel_id: 5,
        channel_exists: true,
        cost_configured: false,
        currency: 'USD',
        discount: 1,
        exchange_rate: 0,
        upstream_native: 0,
      },
      {
        ...row,
        name: 'line-b',
        channel_id: 6,
        channel_exists: true,
        cost_configured: true,
        currency: 'CNY',
        discount: 0.7,
        exchange_rate: 7.2,
        requests: 2,
        downstream_usd: 4.2,
        upstream_usd: 2.8,
        margin_usd: 1.4,
        upstream_native: 20.16,
      },
      {
        ...row,
        name: '',
        channel_id: 9,
        channel_exists: false,
        cost_configured: false,
        currency: 'USD',
        discount: 1,
        exchange_rate: 0,
        upstream_native: 0,
      },
    ],
  }
}

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <SettlementPanel />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.spyOn(api, 'get').mockImplementation(async () => ({
    data: { success: true, data: report() },
  }))
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('settlement by channel', () => {
  it('saving a cost writes only that channel', async () => {
    const put = vi
      .spyOn(api, 'put')
      .mockResolvedValue({ data: { success: true } })
    renderPanel()

    await userEvent.click(
      await screen.findByRole('button', { name: /line-a \(#5\)/ })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText('Discount on the official price'),
      '0.6'
    )
    await userEvent.selectOptions(within(dialog).getByRole('combobox'), 'CNY')
    await userEvent.type(
      within(dialog).getByLabelText(
        'Exchange rate agreed with the upstream (CNY per 1 USD)'
      ),
      '7.2'
    )
    expect(within(dialog).getByText(/¥432\.00/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))

    expect(put).toHaveBeenCalledWith('/api/option/ferry_channel_cost', {
      channel_ids: [5],
      cost: { currency: 'CNY', discount: 0.6, exchange_rate: 7.2 },
    })
  })

  it('a CNY channel without an exchange rate cannot be saved', async () => {
    renderPanel()
    await userEvent.click(
      await screen.findByRole('button', { name: /line-a \(#5\)/ })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText('Discount on the official price'),
      '0.6'
    )
    await userEvent.selectOptions(within(dialog).getByRole('combobox'), 'CNY')
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('clearing a cost removes it', async () => {
    const put = vi
      .spyOn(api, 'put')
      .mockResolvedValue({ data: { success: true } })
    renderPanel()
    await userEvent.click(
      await screen.findByRole('button', { name: /line-b \(#6\)/ })
    )
    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByLabelText('Discount on the official price')
    ).toHaveValue(0.7)
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Clear cost' })
    )
    expect(put).toHaveBeenCalledWith('/api/option/ferry_channel_cost', {
      channel_ids: [6],
      cost: null,
    })
  })

  it('the total row sums payable per currency', async () => {
    renderPanel()
    const table = (await screen.findByText('line-b (#6)')).closest('table')
    expect(table).not.toBeNull()
    const footer = within(table as HTMLTableElement)
      .getAllByRole('row')
      .at(-1)
    expect(footer).toHaveTextContent('Total')
    expect(footer).toHaveTextContent(/\$3.*\+.*¥20\.16/)
  })

  it('deleted channels are listed without a cost button', async () => {
    renderPanel()
    expect(await screen.findByText('#9 (deleted)')).toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: /Set cost for/ })
    ).toHaveLength(2)
  })
})
