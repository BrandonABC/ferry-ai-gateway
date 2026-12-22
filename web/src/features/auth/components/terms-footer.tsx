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

import { PRIVACY_PATH, TERMS_PATH } from '@/features/ferry-site/lib/site-config'
import { cn } from '@/lib/utils'

interface TermsFooterProps {
  variant?: 'sign-in' | 'sign-up'
  className?: string
}

// Ferry AI：协议固定指向官网的用户协议和隐私政策，不再按后台是否填写协议来决定显示。
export function TermsFooter({
  variant = 'sign-in',
  className,
}: TermsFooterProps) {
  const { t } = useTranslation()
  const text =
    variant === 'sign-in'
      ? 'By clicking sign in, you agree to our'
      : 'By creating an account, you agree to our'

  return (
    <p className={cn('text-muted-foreground text-center text-xs', className)}>
      {t(text)}{' '}
      <a
        href={TERMS_PATH}
        className='hover:text-primary underline underline-offset-4'
      >
        {t('User Agreement')}
      </a>{' '}
      {t('and')}{' '}
      <a
        href={PRIVACY_PATH}
        className='hover:text-primary underline underline-offset-4'
      >
        {t('Privacy Policy')}
      </a>
      .
    </p>
  )
}
