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
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { handleServerError } from '@/lib/handle-server-error'

import {
  probeChannelAuthenticity,
  type ChannelAuthenticityReport,
} from '../../api'
import { useChannels } from '../channels-provider'

type ChannelAuthenticityDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChannelAuthenticityDialog(
  props: ChannelAuthenticityDialogProps
) {
  const { t } = useTranslation()
  const { currentRow } = useChannels()
  const [isRunning, setIsRunning] = useState(false)
  const [report, setReport] = useState<ChannelAuthenticityReport | null>(null)

  const runCheck = async () => {
    if (!currentRow) return
    setIsRunning(true)
    try {
      const next = await probeChannelAuthenticity(currentRow.id, {
        model: currentRow.test_model || undefined,
      })
      setReport(next)
    } catch (error) {
      handleServerError(error)
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <Dialog
      open={props.open}
      onOpenChange={(open) => {
        if (!open) setReport(null)
        props.onOpenChange(open)
      }}
      title={t('Check model authenticity')}
      description={t(
        'Send a small probe suite to this upstream channel and compare usage, cache, tokenizer, and capability signals.'
      )}
      footer={
        <Button onClick={runCheck} disabled={isRunning || !currentRow}>
          {isRunning ? <Loader2 className='animate-spin' /> : null}
          {t('Run authenticity check')}
        </Button>
      }
    >
      {report ? (
        <div className='space-y-3'>
          <Alert>
            <AlertTitle>{t(report.verdict)}</AlertTitle>
            <AlertDescription>
              {t('Requested {{requested}}, returned {{returned}}', {
                requested: report.requested_model,
                returned: report.returned_model || t('unknown'),
              })}
            </AlertDescription>
          </Alert>
          <ul className='space-y-2 text-sm'>
            {report.checks.map((check) => (
              <li key={`${check.id}-${check.detail}`}>
                <span className='font-medium'>
                  {check.pass ? t('Pass') : t('Fail')} · {check.id}
                </span>
                <div className='text-muted-foreground'>{check.detail}</div>
              </li>
            ))}
          </ul>
          <p className='text-muted-foreground text-sm'>{report.note}</p>
        </div>
      ) : (
        <p className='text-muted-foreground text-sm'>
          {t(
            'This check spends a small amount of upstream quota. It looks for hidden input tokens, tokenizer drift, cache write/hit, reasoning, and JSON schema support.'
          )}
        </p>
      )}
    </Dialog>
  )
}
