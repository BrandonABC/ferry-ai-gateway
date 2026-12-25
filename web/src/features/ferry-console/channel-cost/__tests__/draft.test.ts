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
import { describe, expect, it } from 'vitest'

import {
  channelCostPerUSD,
  discountFigures,
  draftFromChannelCost,
  parseChannelCostDraft,
} from '../lib'

describe('channel cost draft', () => {
  it('an empty discount means the channel has no cost', () => {
    expect(
      parseChannelCostDraft({
        currency: 'CNY',
        discount: ' ',
        exchangeRate: '',
      })
    ).toEqual({ valid: true, cost: null })
  })

  it('a USD discount ignores any exchange rate', () => {
    expect(
      parseChannelCostDraft({
        currency: 'USD',
        discount: '0.6',
        exchangeRate: '7',
      })
    ).toEqual({ valid: true, cost: { currency: 'USD', discount: 0.6 } })
  })

  it('a CNY discount without a positive exchange rate is invalid', () => {
    for (const exchangeRate of ['', '0', '-7', 'abc']) {
      expect(
        parseChannelCostDraft({
          currency: 'CNY',
          discount: '0.6',
          exchangeRate,
        })
      ).toEqual({ valid: false })
    }
  })

  it('a non-positive discount is invalid', () => {
    expect(
      parseChannelCostDraft({
        currency: 'USD',
        discount: '0',
        exchangeRate: '',
      })
    ).toEqual({ valid: false })
  })

  it('a stored CNY cost round-trips through the draft', () => {
    const cost = { currency: 'CNY' as const, discount: 0.6, exchange_rate: 7.2 }
    expect(parseChannelCostDraft(draftFromChannelCost(cost))).toEqual({
      valid: true,
      cost,
    })
  })

  it('a CNY cost per official dollar is discount times rate', () => {
    expect(
      channelCostPerUSD({ currency: 'CNY', discount: 0.6, exchange_rate: 7.2 })
    ).toBeCloseTo(4.32)
    expect(discountFigures(0.65)).toEqual({ percent: 65, zhe: 6.5 })
  })
})
