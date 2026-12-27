import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/shared/notice'
import { PERMISSIONS, usePermission } from '@/lib/permissions'

interface DeactivatedNoticeProps {
  isSeller: boolean
  isStoreBlocked?: boolean
}

export function DeactivatedNotice({ isSeller, isStoreBlocked = false }: DeactivatedNoticeProps) {
  const { t } = useTranslation()
  const canActivate = usePermission(PERMISSIONS.users.activate)
  return (
    <Notice title={t('users:deactivated_notice.title')}>
      <p>{t(isSeller ? 'users:deactivated_notice.seller' : 'users:deactivated_notice.user')}</p>
      {isStoreBlocked && <p>{t('users:deactivated_notice.store_blocked')}</p>}
      {!canActivate && <p>{t('users:deactivated_notice.no_permission')}</p>}
    </Notice>
  )
}
