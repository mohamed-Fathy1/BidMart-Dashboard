import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { PermissionDenied } from '@/routes/_authed'
import {
  parseListSearchBase,
  readEnum,
  readIsoDate,
  type ListSearchBase,
} from '@/lib/list-search'
import { SHIPMENT_STATUSES, type ShipmentStatus } from '@/types/api'

export interface ShipmentsSearch extends ListSearchBase {
  status?: ShipmentStatus
  from?: string
  to?: string
  /** Destination country, ISO alpha-2. */
  country?: string
}

function readIso2(raw: unknown): string | undefined {
  return typeof raw === 'string' && /^[A-Za-z]{2}$/.test(raw) ? raw.toUpperCase() : undefined
}

export const Route = createFileRoute('/_authed/shipping/shipments')({
  validateSearch: (search: Record<string, unknown>): ShipmentsSearch => ({
    ...parseListSearchBase(search),
    status: readEnum(search.status, SHIPMENT_STATUSES),
    from: readIsoDate(search.from),
    to: readIsoDate(search.to),
    country: readIso2(search.country),
  }),
  component: ShipmentsLayout,
})

function ShipmentsLayout() {
  const allowed = usePermission(PERMISSIONS.shipments.view)
  if (!allowed) return <PermissionDenied />
  return <Outlet />
}
