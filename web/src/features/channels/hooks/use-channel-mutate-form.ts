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
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { saveChannelCosts } from '@/features/ferry-console/channel-cost/api'
import type { ChannelCost } from '@/features/ferry-console/channel-cost/lib'
import {
  ADMIN_PERMISSION_ACTIONS,
  ADMIN_PERMISSION_RESOURCES,
  hasPermission,
} from '@/lib/admin-permissions'
import { handleServerError } from '@/lib/handle-server-error'
import { createServerError } from '@/lib/server-error-message'
import { useAuthStore } from '@/stores/auth-store'

import { createChannel, updateChannel } from '../api'
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../constants'
import {
  transformFormDataToCreatePayload,
  transformFormDataToUpdatePayload,
  type ChannelFormValues,
} from '../lib'
import type { Channel } from '../types'

type UseChannelMutateFormParams = {
  currentRow?: Channel | null
  isEditing: boolean
  isMultiKeyChannel: boolean
  /**
   * The upstream cost to save with the channel; undefined leaves the stored
   * cost alone.
   */
  channelCost?: { valid: true; cost: ChannelCost | null } | { valid: false }
  onSuccess: () => void
}

const SENSITIVE_UPDATE_FIELDS = [
  'type',
  'key',
  'base_url',
  'openai_organization',
  'param_override',
  'header_override',
  'setting',
  'settings',
  'other',
] satisfies (keyof Channel)[]

export function useChannelMutateForm(props: UseChannelMutateFormParams) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((s) => s.auth.user)
  const canEditSensitive = hasPermission(
    currentUser,
    ADMIN_PERMISSION_RESOURCES.CHANNEL,
    ADMIN_PERMISSION_ACTIONS.SENSITIVE_WRITE
  )

  return useMutation({
    mutationFn: async (
      data: ChannelFormValues
    ): Promise<{
      messageKey: string
      channelId?: number
      costSaveError?: unknown
    }> => {
      const channelCost = props.channelCost
      if (channelCost?.valid === false) {
        throw new Error(t('Fix the upstream cost before saving'))
      }
      // The channel is already saved when this runs, so a failure here is
      // reported on its own instead of failing the whole save.
      const saveCost = async (channelIds: number[]) => {
        if (!channelCost?.valid || channelIds.length === 0) return undefined
        try {
          await saveChannelCosts(channelIds, channelCost.cost)
          return undefined
        } catch (error) {
          return error
        }
      }
      if (props.isEditing && props.currentRow) {
        const payload = transformFormDataToUpdatePayload(
          data,
          props.currentRow.id
        )
        if (!data.key?.trim()) {
          delete payload.key
        }
        if (!canEditSensitive) {
          for (const field of SENSITIVE_UPDATE_FIELDS) {
            delete payload[field]
          }
        }
        const payloadWithKeyMode =
          canEditSensitive &&
          props.isMultiKeyChannel &&
          data.key?.trim() &&
          data.key_mode
            ? {
                ...payload,
                key_mode: data.key_mode,
              }
            : payload

        const response = await updateChannel(props.currentRow.id, {
          ...payloadWithKeyMode,
          ...(canEditSensitive && props.isMultiKeyChannel
            ? { multi_key_mode: data.multi_key_type }
            : {}),
        })
        if (!response.success) {
          throw createServerError(response, t(ERROR_MESSAGES.UPDATE_FAILED))
        }
        return {
          messageKey: SUCCESS_MESSAGES.UPDATED,
          costSaveError: await saveCost([props.currentRow.id]),
        }
      }

      const payload = transformFormDataToCreatePayload(data)
      const response = await createChannel(payload)
      if (!response.success) {
        throw createServerError(response, t(ERROR_MESSAGES.CREATE_FAILED))
      }
      // A login plugin opens its login dialog on the new channel.
      const createdIds: number[] = response.data?.ids ?? []
      return {
        messageKey: SUCCESS_MESSAGES.CREATED,
        channelId: createdIds[0],
        costSaveError: await saveCost(createdIds),
      }
    },
    onSuccess: (result) => {
      toast.success(t(result.messageKey))
      if (props.channelCost?.valid) {
        // The editor reloads costs from here; a cached copy would write the
        // old cost back on the next save.
        void queryClient.invalidateQueries({ queryKey: ['ferry-channel-cost'] })
        void queryClient.invalidateQueries({ queryKey: ['ferry-settlement'] })
      }
      if (result.costSaveError) {
        handleServerError(
          result.costSaveError,
          t('The channel was saved, but its upstream cost was not')
        )
      }
      props.onSuccess()
    },
    onError: (error: unknown) => {
      handleServerError(error, t(ERROR_MESSAGES.CREATE_FAILED))
    },
  })
}
