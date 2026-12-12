import { createFileRoute } from '@tanstack/react-router'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { PermissionDenied } from '@/routes/_authed'
import { parseListSearchBase, readEnum, type ListSearchBase } from '@/lib/list-search'
import { ShippingCasesPage } from '@/features/shipping/shipping-cases-page'
import type { ShippingCaseStatus } from '@/types/api'

export interface ShippingCasesSearch extends ListSearchBase {
  status?: ShippingCaseStatus
}

const CASE_STATUSES: readonly ShippingCaseStatus[] = ['OPEN', 'RESOLVED']

export const Route = createFileRoute('/_authed/shipping/cases')({
  validateSearch: (search: Record<string, unknown>): ShippingCasesSearch => ({
    ...parseListSearchBase(search),
    status: readEnum(search.status, CASE_STATUSES),
  }),
  component: ShippingCasesRoute,
})

function ShippingCasesRoute() {
  const allowed = usePermission(PERMISSIONS.shipments.view)
  if (!allowed) return <PermissionDenied />
  return <ShippingCasesPage />
}
