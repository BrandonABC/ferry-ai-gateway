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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  channelCostQueryKey,
  saveChannelCosts,
} from '@/features/ferry-console/channel-cost/api'
import {
  discountFigures,
  formatSettlementAmount,
  type ChannelCost,
  type SettlementCurrency,
} from '@/features/ferry-console/channel-cost/lib'
import { toIntlLocale } from '@/i18n/languages'
import { api } from '@/lib/api'
import { formatBillingCurrencyFromUSD } from '@/lib/currency'
import { requireServerSuccess } from '@/lib/server-error-message'

import { ChannelCostDialog } from './channel-cost-dialog'
import type {
  ChannelSettlementRow,
  SettlementReport,
  SettlementRow,
} from './settlement-config'

const PAYABLE_CURRENCIES: SettlementCurrency[] = ['USD', 'CNY']

function money(value: number) {
  return formatBillingCurrencyFromUSD(value, { digitsSmall: 6 })
}

function SettlementTable(props: { title: string; rows: SettlementRow[] }) {
  const { t } = useTranslation()
  return (
    <div className='space-y-2'>
      <h3 className='text-sm font-medium'>{props.title}</h3>
      <div className='overflow-x-auto rounded-md border'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b text-left'>
              <th className='p-2'>{t('Name')}</th>
              <th className='p-2'>{t('Requests')}</th>
              <th className='p-2'>{t('Downstream spend')}</th>
              <th className='p-2'>{t('Upstream payable')}</th>
              <th className='p-2'>{t('Margin')}</th>
            </tr>
          </thead>
          <tbody>
            {props.rows.map((row) => (
              <tr key={row.name} className='border-b last:border-0'>
                <td className='p-2'>{row.name}</td>
                <td className='p-2'>{row.requests}</td>
                <td className='p-2'>{money(row.downstream_usd)}</td>
                <td className='p-2'>{money(row.upstream_usd)}</td>
                <td className='p-2'>{money(row.margin_usd)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ChannelTable(props: {
  report: SettlementReport
  channelLabel: (row: ChannelSettlementRow) => string
  onEdit: (row: ChannelSettlementRow) => void
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const payable = (value: number, currency: SettlementCurrency) =>
    currency === 'USD'
      ? money(value)
      : formatSettlementAmount(value, currency, locale)
  const costLabel = (row: ChannelSettlementRow) => {
    const figures = discountFigures(row.discount)
    if (row.currency === 'CNY') {
      return t('{{percent}}% of official price, CNY at {{rate}}', {
        ...figures,
        rate: row.exchange_rate,
      })
    }
    return t('{{percent}}% of official price, USD', figures)
  }
  const totalPayable = PAYABLE_CURRENCIES.filter(
    (currency) => (props.report.payable_by_currency[currency] ?? 0) > 0
  )
    .map((currency) =>
      payable(props.report.payable_by_currency[currency] ?? 0, currency)
    )
    .join(' + ')

  return (
    <div className='space-y-2'>
      <h3 className='text-sm font-medium'>{t('By channel')}</h3>
      <p className='text-muted-foreground text-xs'>
        {t(
          'Spend, payable and margin are in US dollars; a CNY cost is turned into dollars at its channel’s own rate. Paid amount is what you actually pay each upstream, in its currency.'
        )}
      </p>
      <div className='overflow-x-auto rounded-md border'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b text-left'>
              <th className='p-2'>{t('Channel')}</th>
              <th className='p-2'>{t('Upstream cost')}</th>
              <th className='p-2'>{t('Requests')}</th>
              <th className='p-2'>{t('Downstream spend')}</th>
              <th className='p-2'>{t('Upstream payable')}</th>
              <th className='p-2'>{t('Margin')}</th>
              <th className='p-2'>{t('Paid amount')}</th>
              <th className='p-2'>
                <span className='sr-only'>{t('Actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {props.report.by_channel.map((row) => (
              <tr key={row.channel_id} className='border-b'>
                <td className='p-2'>{props.channelLabel(row)}</td>
                <td className='p-2'>
                  {row.cost_configured ? (
                    costLabel(row)
                  ) : (
                    <span className='text-amber-600 dark:text-amber-400'>
                      {t('Not set')}
                    </span>
                  )}
                </td>
                <td className='p-2'>{row.requests}</td>
                <td className='p-2'>{money(row.downstream_usd)}</td>
                <td className='p-2'>{money(row.upstream_usd)}</td>
                <td className='p-2'>{money(row.margin_usd)}</td>
                <td className='p-2'>
                  {payable(row.upstream_native, row.currency)}
                </td>
                <td className='p-2 text-right'>
                  {row.channel_exists && (
                    <Button
                      size='sm'
                      variant='outline'
                      aria-label={t('Set cost for {{channel}}', {
                        channel: props.channelLabel(row),
                      })}
                      onClick={() => props.onEdit(row)}
                    >
                      {t('Set cost')}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className='bg-muted/50 font-medium'>
              <td className='p-2'>{t('Total')}</td>
              <td className='p-2' />
              <td className='p-2'>{props.report.total.requests}</td>
              <td className='p-2'>
                {money(props.report.total.downstream_usd)}
              </td>
              <td className='p-2'>{money(props.report.total.upstream_usd)}</td>
              <td className='p-2'>{money(props.report.total.margin_usd)}</td>
              <td className='p-2'>{totalPayable || money(0)}</td>
              <td className='p-2' />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

export function SettlementPanel() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<ChannelSettlementRow | null>(null)
  const query = useQuery({
    queryKey: ['ferry-settlement'],
    queryFn: async () => {
      const response = await api.get<{
        success: boolean
        data: SettlementReport
      }>('/api/option/ferry_settlement')
      return requireServerSuccess(response.data).data
    },
  })
  const report = query.data ?? null
  const saveCost = useMutation({
    mutationFn: async (input: {
      channelId: number
      cost: ChannelCost | null
    }) => {
      await saveChannelCosts([input.channelId], input.cost)
      return input.channelId
    },
    onSuccess: async (channelId) => {
      toast.success(t('Settlement settings saved'))
      setEditing(null)
      await queryClient.invalidateQueries({
        queryKey: channelCostQueryKey(channelId),
      })
      await query.refetch()
    },
  })

  const channelLabel = (row: ChannelSettlementRow) => {
    if (!row.channel_exists) {
      return t('#{{id}} (deleted)', { id: row.channel_id })
    }
    return `${row.name} (#${row.channel_id})`
  }

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-muted-foreground text-sm'>
          {t(
            'Upstream payable is estimated as the official price of each request times the cost of the channel that served it.'
          )}
        </p>
        <Button
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          {t('Refresh settlement')}
        </Button>
      </div>
      {report && report.unconfigured_channels > 0 && (
        <p className='text-sm text-amber-600 dark:text-amber-400'>
          {report.discount_configured
            ? t(
                '{{count}} channels have no cost set and use the upstream discount set on the server.',
                { count: report.unconfigured_channels }
              )
            : t(
                '{{count}} channels have no cost set and are shown at the official price.',
                { count: report.unconfigured_channels }
              )}
        </p>
      )}
      {report ? (
        <>
          <div className='grid gap-3 sm:grid-cols-3'>
            <div className='rounded-md border p-3'>
              <div className='text-muted-foreground text-xs'>
                {t('Downstream spend')}
              </div>
              <div className='text-lg font-medium'>
                {money(report.total.downstream_usd)}
              </div>
            </div>
            <div className='rounded-md border p-3'>
              <div className='text-muted-foreground text-xs'>
                {t('Upstream payable')}
              </div>
              <div className='text-lg font-medium'>
                {money(report.total.upstream_usd)}
              </div>
            </div>
            <div className='rounded-md border p-3'>
              <div className='text-muted-foreground text-xs'>{t('Margin')}</div>
              <div className='text-lg font-medium'>
                {money(report.total.margin_usd)}
              </div>
            </div>
          </div>
          <ChannelTable
            report={report}
            channelLabel={channelLabel}
            onEdit={setEditing}
          />
          <SettlementTable title={t('By user')} rows={report.by_user} />
          <SettlementTable title={t('By model')} rows={report.by_model} />
          {editing && (
            <ChannelCostDialog
              row={editing}
              channelLabel={channelLabel(editing)}
              saving={saveCost.isPending}
              onOpenChange={(open) => {
                if (!open) setEditing(null)
              }}
              onSave={(cost) =>
                saveCost.mutate({ channelId: editing.channel_id, cost })
              }
            />
          )}
        </>
      ) : (
        <p className='text-muted-foreground text-sm'>
          {t('Click refresh to load upstream payable and downstream spend.')}
        </p>
      )}
    </div>
  )
}
