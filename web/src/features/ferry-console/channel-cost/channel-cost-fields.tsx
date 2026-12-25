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
import { useTranslation } from 'react-i18next'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { toIntlLocale } from '@/i18n/languages'

import {
  channelCostPerUSD,
  discountFigures,
  formatSettlementAmount,
  parseChannelCostDraft,
  type ChannelCostDraft,
  type SettlementCurrency,
} from './lib'

type ChannelCostFieldsProps = {
  draft: ChannelCostDraft
  onChange: (draft: ChannelCostDraft) => void
  /** Prefix for input ids, unique on the page. */
  idPrefix: string
  disabled?: boolean
}

/** Discount, billing currency and agreed exchange rate of a channel's upstream, with a worked example. */
export function ChannelCostFields(props: ChannelCostFieldsProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const parsed = parseChannelCostDraft(props.draft)
  const discount = Number(props.draft.discount)
  const discountShown =
    props.draft.discount.trim() !== '' &&
    Number.isFinite(discount) &&
    discount > 0
  const rate = Number(props.draft.exchangeRate)
  const rateInvalid =
    props.draft.exchangeRate !== '' && !(Number.isFinite(rate) && rate > 0)

  return (
    <div className='space-y-4'>
      <div className='space-y-2'>
        <Label htmlFor={`${props.idPrefix}-discount`}>
          {t('Discount on the official price')}
        </Label>
        <Input
          id={`${props.idPrefix}-discount`}
          type='number'
          inputMode='decimal'
          min='0'
          step='any'
          placeholder='0.6'
          disabled={props.disabled}
          value={props.draft.discount}
          aria-invalid={props.draft.discount !== '' && !discountShown}
          onChange={(event) =>
            props.onChange({ ...props.draft, discount: event.target.value })
          }
        />
        <p className='text-muted-foreground text-xs'>
          {discountShown
            ? t('{{percent}}% of the official price', discountFigures(discount))
            : t('For 60% of the official price, enter 0.6.')}
        </p>
      </div>
      <div className='space-y-2'>
        <Label htmlFor={`${props.idPrefix}-currency`}>
          {t('Billing currency')}
        </Label>
        <NativeSelect
          id={`${props.idPrefix}-currency`}
          disabled={props.disabled}
          value={props.draft.currency}
          onChange={(event) =>
            props.onChange({
              ...props.draft,
              currency: event.target.value as SettlementCurrency,
            })
          }
        >
          <NativeSelectOption value='USD'>{t('US dollars')}</NativeSelectOption>
          <NativeSelectOption value='CNY'>
            {t('Chinese yuan')}
          </NativeSelectOption>
        </NativeSelect>
      </div>
      {props.draft.currency === 'CNY' && (
        <div className='space-y-2'>
          <Label htmlFor={`${props.idPrefix}-rate`}>
            {t('Exchange rate agreed with the upstream (CNY per 1 USD)')}
          </Label>
          <Input
            id={`${props.idPrefix}-rate`}
            type='number'
            inputMode='decimal'
            min='0'
            step='any'
            placeholder='7.2'
            disabled={props.disabled}
            value={props.draft.exchangeRate}
            aria-invalid={rateInvalid}
            onChange={(event) =>
              props.onChange({
                ...props.draft,
                exchangeRate: event.target.value,
              })
            }
          />
          <p className='text-muted-foreground text-xs'>
            {t(
              'For "1 yuan buys 1 dollar of credit", enter a discount of 1 and a rate of 1.'
            )}
          </p>
        </div>
      )}
      {parsed.valid && parsed.cost && (
        <p className='bg-muted rounded-md p-2 text-sm'>
          {t(
            'Usage worth {{official}} at the official price costs you {{cost}}.',
            {
              official: formatSettlementAmount(100, 'USD', locale),
              cost: formatSettlementAmount(
                100 * channelCostPerUSD(parsed.cost),
                parsed.cost.currency,
                locale
              ),
            }
          )}
        </p>
      )}
    </div>
  )
}
