import { createFileRoute } from '@tanstack/react-router'
import { ShipmentsListPage } from '@/features/shipping/shipments-list-page'

export const Route = createFileRoute('/_authed/shipping/shipments/')({
  component: ShipmentsListPage,
})
