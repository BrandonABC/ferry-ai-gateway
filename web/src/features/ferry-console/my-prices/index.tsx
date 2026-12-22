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
import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ModelPriceCell } from '@/features/pricing/components/model-price-cell'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import { isDynamicPricingModel } from '@/features/pricing/lib/dynamic-price'
import { isTokenBasedModel } from '@/features/pricing/lib/model-helpers'
import { formatPrice } from '@/features/pricing/lib/price'
import type { PricingModel } from '@/features/pricing/types'
import { useAuthStore } from '@/stores/auth-store'

import { selectAccountModels } from './select-account-models'

const DEFAULT_GROUP = 'default'

export function MyPrices() {
  const { t } = useTranslation()
  const group = useAuthStore((state) => state.auth.user?.group) || DEFAULT_GROUP
  const [query, setQuery] = useState('')
  const { models, isLoading, error, refetch, priceRate, usdExchangeRate } =
    usePricingData()

  const rows = useMemo(
    () => selectAccountModels(models, group, query),
    [models, group, query]
  )
  const priceOptions = {
    tokenUnit: 'M' as const,
    priceRate,
    usdExchangeRate,
    showRechargePrice: false,
    selectedGroup: group,
  }

  const cachedInputPrice = (model: PricingModel) => {
    if (
      isDynamicPricingModel(model) ||
      !isTokenBasedModel(model) ||
      model.cache_ratio === null ||
      model.cache_ratio === undefined
    ) {
      return '—'
    }
    return formatPrice(
      model,
      'cache',
      'M',
      false,
      priceRate,
      usdExchangeRate,
      group,
      false
    )
  }

  let content
  if (isLoading) {
    content = (
      <div className='space-y-2' aria-busy='true'>
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className='h-12 w-full' />
        ))}
      </div>
    )
  } else if (error) {
    content = (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t('Failed to load prices')}</EmptyTitle>
        </EmptyHeader>
        <Button variant='outline' onClick={() => void refetch()}>
          {t('Retry')}
        </Button>
      </Empty>
    )
  } else if (rows.length === 0) {
    content = (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>
            {query
              ? t('No models matched your search.')
              : t('No models are available to your account yet.')}
          </EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  } else {
    content = (
      <div className='overflow-hidden rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Model')}</TableHead>
              <TableHead>{t('Price')}</TableHead>
              <TableHead className='text-right'>{t('Cached input')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((model) => (
              <TableRow key={model.model_name}>
                <TableCell className='align-top'>
                  <div className='font-medium break-all'>
                    {model.model_name}
                  </div>
                  {model.vendor_name && (
                    <div className='text-muted-foreground text-xs'>
                      {model.vendor_name}
                    </div>
                  )}
                </TableCell>
                <TableCell className='min-w-56 align-top'>
                  <ModelPriceCell
                    model={model}
                    options={priceOptions}
                    showExpression={false}
                  />
                </TableCell>
                <TableCell className='text-right align-top font-mono text-sm tabular-nums'>
                  {cachedInputPrice(model)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('My prices')}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className='space-y-4'>
          <p className='text-muted-foreground text-sm'>
            {t(
              'These are the prices in your agreement, per 1M tokens unless noted. We let you know in advance before any change.'
            )}
          </p>
          <div className='relative max-w-sm'>
            <Search className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2' />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('Search models')}
              aria-label={t('Search models')}
              className='ps-9'
            />
          </div>
          {content}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
