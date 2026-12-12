import { createFileRoute } from '@tanstack/react-router'
import { ShipmentDetailPage } from '@/features/shipping/shipment-detail-page'

export const Route = createFileRoute('/_authed/shipping/shipments/$shipmentId')({
  component: ShipmentDetailRoute,
})

function ShipmentDetailRoute() {
  const { shipmentId } = Route.useParams()
  // A fresh instance per shipment so dialog state and the weight-charge lock cannot leak across.
  return <ShipmentDetailPage key={shipmentId} id={shipmentId} />
}
