import { createFileRoute } from '@tanstack/react-router'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { PermissionDenied } from '@/routes/_authed'
import { StatusMappingsPage } from '@/features/shipping/status-mappings-page'

export const Route = createFileRoute('/_authed/shipping/status-mappings')({
  component: StatusMappingsRoute,
})

function StatusMappingsRoute() {
  const allowed = usePermission(PERMISSIONS.shipments.view)
  if (!allowed) return <PermissionDenied />
  return <StatusMappingsPage />
}
