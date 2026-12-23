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
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { formatBillingCurrencyFromUSD } from '@/lib/currency'
import { requireServerSuccess } from '@/lib/server-error-message'

type SettlementRow = {
  name: string
  requests: number
  prompt_tokens: number
  output_tokens: number
  downstream_usd: number
  official_usd: number
  upstream_usd: number
  margin_usd: number
}

type SettlementReport = {
  discount_configured: boolean
  upstream_discount: number
  total: SettlementRow
  by_user: SettlementRow[]
  by_model: SettlementRow[]
}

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

export function SettlementPanel() {
  const { t } = useTranslation()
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

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-muted-foreground text-sm'>
          {t(
            'Upstream payable is estimated as the official price of each request times the upstream discount set on the server.'
          )}
        </p>
        <Button
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          {t('Refresh settlement')}
        </Button>
      </div>
      {report && !report.discount_configured && (
        <p className='text-sm text-amber-600 dark:text-amber-400'>
          {t(
            'The upstream discount is not set, so upstream payable is shown at the official price.'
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
          <SettlementTable title={t('By user')} rows={report.by_user} />
          <SettlementTable title={t('By model')} rows={report.by_model} />
        </>
      ) : (
        <p className='text-muted-foreground text-sm'>
          {t('Click refresh to load upstream payable and downstream spend.')}
        </p>
      )}
    </div>
  )
}
