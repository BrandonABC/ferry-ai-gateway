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
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

import { CHANNEL_FORM_DEFAULT_VALUES } from '../../lib/channel-form'
import { useChannelMutateForm } from '../use-channel-mutate-form'

function wrapper(props: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return (
    <QueryClientProvider client={client}>{props.children}</QueryClientProvider>
  )
}

const formValues = {
  ...CHANNEL_FORM_DEFAULT_VALUES,
  name: 'line',
  key: 'test-key',
  models: 'm1',
}

beforeEach(() => {
  useAuthStore.getState().auth.setUser({
    id: 1,
    username: 'root',
    role: 100,
    quota: 0,
    used_quota: 0,
    request_count: 0,
  })
})

afterEach(() => vi.restoreAllMocks())

describe('channel save with upstream cost', () => {
  it('a created batch of channels all get the cost', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({
      data: { success: true, data: { ids: [11, 12] } },
    })
    const put = vi
      .spyOn(api, 'put')
      .mockResolvedValue({ data: { success: true } })
    const cost = { currency: 'USD' as const, discount: 0.6 }
    const { result } = renderHook(
      () =>
        useChannelMutateForm({
          isEditing: false,
          isMultiKeyChannel: false,
          channelCost: { valid: true, cost },
          onSuccess: () => {},
        }),
      { wrapper }
    )

    await act(() => result.current.mutateAsync(formValues))

    expect(put).toHaveBeenCalledWith('/api/option/ferry_channel_cost', {
      channel_ids: [11, 12],
      cost,
    })
  })

  it('an invalid cost stops the channel from being saved', async () => {
    const post = vi.spyOn(api, 'post')
    const { result } = renderHook(
      () =>
        useChannelMutateForm({
          isEditing: false,
          isMultiKeyChannel: false,
          channelCost: { valid: false },
          onSuccess: () => {},
        }),
      { wrapper }
    )

    act(() => result.current.mutate(formValues))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(post).not.toHaveBeenCalled()
  })

  it('no cost given leaves the stored cost alone', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({
      data: { success: true, data: { ids: [11] } },
    })
    const put = vi.spyOn(api, 'put')
    const { result } = renderHook(
      () =>
        useChannelMutateForm({
          isEditing: false,
          isMultiKeyChannel: false,
          onSuccess: () => {},
        }),
      { wrapper }
    )

    await act(() => result.current.mutateAsync(formValues))

    expect(put).not.toHaveBeenCalled()
  })
})
