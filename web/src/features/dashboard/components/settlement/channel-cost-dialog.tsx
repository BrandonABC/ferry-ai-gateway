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
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { ChannelCostFields } from '@/features/ferry-console/channel-cost/channel-cost-fields'
import {
  draftFromChannelCost,
  parseChannelCostDraft,
  type ChannelCost,
} from '@/features/ferry-console/channel-cost/lib'

import type { ChannelSettlementRow } from './settlement-config'

type ChannelCostDialogProps = {
  row: ChannelSettlementRow
  channelLabel: string
  saving: boolean
  onOpenChange: (open: boolean) => void
  onSave: (cost: ChannelCost | null) => void
}

export function ChannelCostDialog(props: ChannelCostDialogProps) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(() =>
    draftFromChannelCost(
      props.row.cost_configured
        ? {
            currency: props.row.currency,
            discount: props.row.discount,
            exchange_rate: props.row.exchange_rate,
          }
        : null
    )
  )
  const parsed = parseChannelCostDraft(draft)

  return (
    <Dialog
      open
      onOpenChange={props.onOpenChange}
      title={t('Upstream cost of {{channel}}', { channel: props.channelLabel })}
      description={t(
        'Fill in the price the way the upstream quotes it: a discount on the official price, the currency you pay in, and the agreed exchange rate.'
      )}
      footer={
        <>
          {props.row.cost_configured && (
            <Button
              variant='outline'
              disabled={props.saving}
              onClick={() => props.onSave(null)}
            >
              {t('Clear cost')}
            </Button>
          )}
          <Button
            disabled={!parsed.valid || !parsed.cost || props.saving}
            onClick={() =>
              parsed.valid && parsed.cost && props.onSave(parsed.cost)
            }
          >
            {t('Save')}
          </Button>
        </>
      }
    >
      <ChannelCostFields
        idPrefix='settlement-channel-cost'
        draft={draft}
        onChange={setDraft}
      />
    </Dialog>
  )
}
