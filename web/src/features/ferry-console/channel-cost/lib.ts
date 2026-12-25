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
export type SettlementCurrency = 'USD' | 'CNY'

/** A channel's price as the upstream quotes it: a discount on the official USD price, the billing currency, and for CNY the agreed exchange rate. */
export type ChannelCost = {
  currency: SettlementCurrency
  discount: number
  exchange_rate?: number
}

/** What the cost form holds while it is being typed. */
export type ChannelCostDraft = {
  currency: SettlementCurrency
  discount: string
  exchangeRate: string
}

export const EMPTY_CHANNEL_COST_DRAFT: ChannelCostDraft = {
  currency: 'USD',
  discount: '',
  exchangeRate: '',
}

export function draftFromChannelCost(
  cost: ChannelCost | null | undefined
): ChannelCostDraft {
  if (!cost) return EMPTY_CHANNEL_COST_DRAFT
  return {
    currency: cost.currency,
    discount: String(cost.discount),
    exchangeRate: cost.exchange_rate ? String(cost.exchange_rate) : '',
  }
}

function positiveNumber(text: string): number | null {
  const value = Number(text)
  if (text.trim() === '' || !Number.isFinite(value) || value <= 0) return null
  return value
}

/**
 * Reads a draft. An empty discount means the channel has no cost; a draft
 * that is filled in but unusable is invalid.
 */
export function parseChannelCostDraft(
  draft: ChannelCostDraft
): { valid: true; cost: ChannelCost | null } | { valid: false } {
  if (draft.discount.trim() === '') return { valid: true, cost: null }
  const discount = positiveNumber(draft.discount)
  if (discount === null) return { valid: false }
  if (draft.currency === 'USD') {
    return { valid: true, cost: { currency: 'USD', discount } }
  }
  const rate = positiveNumber(draft.exchangeRate)
  if (rate === null) return { valid: false }
  return {
    valid: true,
    cost: { currency: 'CNY', discount, exchange_rate: rate },
  }
}

/** What the upstream charges, in its own currency, for one US dollar of official price. */
export function channelCostPerUSD(cost: ChannelCost): number {
  if (cost.currency === 'CNY') return cost.discount * (cost.exchange_rate ?? 0)
  return cost.discount
}

/** The discount as a percentage and as the Chinese "n 折" figure: 0.65 is 65 and 6.5. */
export function discountFigures(discount: number): {
  percent: number
  zhe: number
} {
  return {
    percent: Math.round(discount * 10000) / 100,
    zhe: Math.round(discount * 1000) / 100,
  }
}

/** Formats an amount in the currency an upstream bills in, not the display currency. */
export function formatSettlementAmount(
  value: number,
  currency: SettlementCurrency,
  locale: Intl.LocalesArgument
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: Math.abs(value) > 0 && Math.abs(value) < 1 ? 6 : 2,
    minimumFractionDigits: 2,
  }).format(value)
}
