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

import { useAuthStore } from '@/stores/auth-store'

export type TopNavLink = {
  title: string
  href: string
  disabled?: boolean
  requiresAuth?: boolean
  external?: boolean
}

/**
 * Ferry AI：顶部导航由代码决定，不再读取后台“顶部导航”设置（HeaderNavModules）。
 * 首页是 Ferry 官网，模型广场登录后可见。
 */
export function useTopNavLinks(): TopNavLink[] {
  const { t } = useTranslation()
  const isAuthed = useAuthStore((s) => !!s.auth.user)

  return [
    { title: t('Home'), href: '/' },
    { title: t('Console'), href: '/dashboard' },
    { title: t('Model Square'), href: '/pricing', requiresAuth: !isAuthed },
  ]
}
