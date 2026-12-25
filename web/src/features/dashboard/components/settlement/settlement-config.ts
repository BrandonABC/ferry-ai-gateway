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
import type { SettlementCurrency } from '@/features/ferry-console/channel-cost/lib'

export type SettlementRow = {
  name: string
  requests: number
  prompt_tokens: number
  output_tokens: number
  downstream_usd: number
  official_usd: number
  upstream_usd: number
  margin_usd: number
}

export type ChannelSettlementRow = SettlementRow & {
  channel_id: number
  channel_exists: boolean
  cost_configured: boolean
  currency: SettlementCurrency
  discount: number
  exchange_rate: number
  upstream_native: number
}

export type SettlementReport = {
  discount_configured: boolean
  upstream_discount: number
  unconfigured_channels: number
  total: SettlementRow
  payable_by_currency: Partial<Record<SettlementCurrency, number>>
  by_user: SettlementRow[]
  by_model: SettlementRow[]
  by_channel: ChannelSettlementRow[]
}
