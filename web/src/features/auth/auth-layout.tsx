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
import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'

import '@/styles/ferry-site.css'
import '@/styles/ferry-auth.css'

type AuthLayoutProps = {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()

  // The sign-in pages always use the light paper style of the public site.
  useEffect(() => {
    const html = document.documentElement
    const hadDark = html.classList.contains('dark')
    const hadLight = html.classList.contains('light')
    html.classList.remove('dark')
    html.classList.add('light')
    return () => {
      if (!hadLight) html.classList.remove('light')
      if (hadDark) html.classList.add('dark')
    }
  }, [])

  return (
    <div className='fa fa-auth'>
      <Link to='/' className='fa-auth-brand' aria-label={t('Home')}>
        {loading ? (
          <>
            <Skeleton className='h-9 w-9 rounded-[10px]' />
            <Skeleton className='h-6 w-24' />
          </>
        ) : (
          <>
            <img src={logo} alt={t('Logo')} />
            <span>{systemName}</span>
          </>
        )}
      </Link>
      <div className='fa-auth-main'>
        <div className='fa-auth-card'>{children}</div>
      </div>
    </div>
  )
}
