import { createFileRoute } from '@tanstack/react-router'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { PermissionDenied } from '@/routes/_authed'
import { AramexAccountPage } from '@/features/shipping/aramex-account-page'

export const Route = createFileRoute('/_authed/shipping/aramex')({
  component: AramexAccountRoute,
})

function AramexAccountRoute() {
  const allowed = usePermission(PERMISSIONS.shipments.manage)
  if (!allowed) return <PermissionDenied />
  return <AramexAccountPage />
}
