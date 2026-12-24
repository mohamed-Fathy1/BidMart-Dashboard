import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import { ChevronDown, ExternalLink, FileText, MapPin, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/permissions/can'
import { DetailField } from '@/components/shared/detail-field'
import { StatusBadge } from '@/components/shared/status-badge'
import { Timeline, type TimelineItem } from '@/components/shared/timeline'
import { CopyableId, SheetSection } from '@/features/reports/order-sheet-parts'
import { format } from '@/lib/format'
import { localizedPair } from '@/lib/localized-name'
import { PERMISSIONS } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import type {
  OrderDrilldown,
  OrderShipment,
  OrderShipmentPickup,
  OrderShipmentRecipient,
  OrderTrackingEvent,
} from '@/types/api'

interface OrderShipmentSectionProps {
  order: OrderDrilldown
  onOpenOrder: (orderId: string) => void
}

export function OrderShipmentSection({ order, onOpenOrder }: OrderShipmentSectionProps) {
  const { t } = useTranslation()
  const { shipment } = order

  if (!shipment) {
    return (
      <SheetSection title={t('reports:order_detail.sections.shipment')}>
        <p className="text-sm text-muted-foreground">
          {order.status === 'CANCELLED'
            ? t('reports:shipment.cancelled_before_shipping')
            : t('reports:shipment.none')}
        </p>
      </SheetSection>
    )
  }

  return (
    <SheetSection
      title={t('reports:order_detail.sections.shipment')}
      action={
        <Can permission={PERMISSIONS.shipments.view}>
          <Button variant="link" size="sm" className="h-auto px-0" asChild>
            <Link to="/shipping/shipments/$shipmentId" params={{ shipmentId: shipment.id }}>
              {t('reports:shipment.view')}
            </Link>
          </Button>
        </Can>
      }
    >
      <div className="space-y-5">
        {shipment.status === 'CREATION_FAILED' && shipment.error && (
          <div className="rounded-lg border border-red-200/70 bg-red-50 px-4 py-3 text-red-700">
            <p className="text-sm font-medium">{t('reports:shipment.creation_error')}</p>
            <p className="mt-0.5 break-words text-xs" dir="auto">{shipment.error}</p>
          </div>
        )}

        <ShipmentFields
          shipment={shipment}
          currencyCode={order.money.currencyCode}
          confirmedByBuyer={order.statusHistory.some(
            (entry) => entry.step === 'DELIVERED' && entry.by === 'BUYER',
          )}
        />

        {(shipment.trackingUrl || shipment.labelUrl) && (
          <div className="flex flex-wrap gap-2">
            {shipment.trackingUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-4" />
                  {t('reports:shipment.track')}
                </a>
              </Button>
            )}
            {shipment.labelUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={shipment.labelUrl} target="_blank" rel="noopener noreferrer">
                  <FileText className="size-4" />
                  {t('reports:shipment.label')}
                </a>
              </Button>
            )}
          </div>
        )}

        {shipment.otherOrders.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {t('reports:shipment.other_orders')}
            </p>
            <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
              {shipment.otherOrders.map((other) => (
                <li
                  key={other.orderId}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto px-0 font-mono text-xs"
                    onClick={() => onOpenOrder(other.orderId)}
                  >
                    <bdi dir="ltr">{other.orderNumber}</bdi>
                  </Button>
                  <StatusBadge type="orderStatus" status={other.status} />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">
              {t('reports:shipment.other_orders_hint')}
            </p>
          </div>
        )}

        {shipment.trackingEvents.length > 0 && <TrackingLog events={shipment.trackingEvents} />}
      </div>
    </SheetSection>
  )
}

interface ShipmentFieldsProps {
  shipment: OrderShipment
  currencyCode: string
  confirmedByBuyer: boolean
}

function ShipmentFields({ shipment, currencyCode, confirmedByBuyer }: ShipmentFieldsProps) {
  const { t } = useTranslation()
  const { pickup, recipient } = shipment

  return (
    <dl className="grid items-start gap-4 sm:grid-cols-2">
      <DetailField
        label={t('reports:shipment.status')}
        value={<StatusBadge type="shipment" status={shipment.status} />}
      />
      <DetailField
        label={t('reports:shipment.arrival')}
        value={<ArrivalValue shipment={shipment} confirmedByBuyer={confirmedByBuyer} />}
      />
      <DetailField label={t('reports:shipment.carrier')} value={shipment.carrier} />
      <DetailField
        label={t('shipping:fields.tracking')}
        value={
          shipment.trackingNumber && (
            <CopyableId id={shipment.trackingNumber} copyLabel={t('reports:shipment.copy_tracking')} />
          )
        }
      />
      {pickup && (
        <DetailField label={t('reports:shipment.pickup')} value={<PickupValue pickup={pickup} />} />
      )}
      {shipment.handlingDeadlineAt && (
        <DetailField
          label={t('shipping:fields.handling_deadline')}
          value={
            <>
              {format.dateTime(shipment.handlingDeadlineAt)}
              {shipment.isLate && (
                <Hint className="text-amber-700">{t('reports:shipment.late')}</Hint>
              )}
            </>
          }
        />
      )}
      <DetailField
        label={t('reports:shipment.parcel')}
        value={
          <span className="tabular-nums">
            {t('shipping:units.kg', { value: format.number(shipment.weightKg) })}
            {shipment.numberOfPieces !== null && (
              <>
                {' · '}
                {t('reports:shipment.pieces', { count: shipment.numberOfPieces })}
              </>
            )}
          </span>
        }
      />
      {shipment.aramexCost !== null && (
        <DetailField
          label={t('shipping:fields.aramex_cost')}
          value={
            <>
              <span className="tabular-nums">
                {format.currency(shipment.aramexCost, { currency: currencyCode })}
              </span>
              <Hint>{t('reports:shipment.cost_hint')}</Hint>
            </>
          }
        />
      )}
      {recipient && (
        <DetailField
          span={2}
          label={t('reports:shipment.recipient')}
          value={<RecipientValue recipient={recipient} />}
        />
      )}
      {shipment.lastTrackedAt && (
        <DetailField
          span={2}
          label={t('reports:shipment.last_tracked')}
          value={format.dateTime(shipment.lastTrackedAt)}
        />
      )}
    </dl>
  )
}

interface ArrivalValueProps {
  shipment: OrderShipment
  confirmedByBuyer: boolean
}

/** Reads `isDelivered`, not `status`: an order can arrive before the carrier reports it. */
function ArrivalValue({ shipment, confirmedByBuyer }: ArrivalValueProps) {
  const { t } = useTranslation()
  if (!shipment.isDelivered) {
    return <span className="text-muted-foreground">{t('reports:shipment.not_arrived')}</span>
  }
  return (
    <>
      <span className="text-emerald-700">
        {shipment.deliveredAt ? format.dateTime(shipment.deliveredAt) : t('reports:shipment.arrived')}
      </span>
      {shipment.status !== 'DELIVERED' && (
        <Hint>
          {confirmedByBuyer
            ? t('reports:shipment.buyer_confirmed')
            : t('reports:shipment.carrier_not_reported')}
        </Hint>
      )}
    </>
  )
}

interface PickupValueProps {
  pickup: OrderShipmentPickup
}

function PickupValue({ pickup }: PickupValueProps) {
  const { t } = useTranslation()
  const times = [pickup.readyTime, pickup.lastPickupTime]
    .filter((time) => time !== null)
    .map(format.wallTime)
    .join(' - ')
  return (
    <>
      {format.calendarDate(pickup.date)}
      {times && (
        <Hint>
          {t('reports:shipment.pickup_window')} <bdi className="tabular-nums">{times}</bdi>
        </Hint>
      )}
      {!pickup.isBooked && (
        <Hint className="text-red-700">{t('reports:shipment.pickup_not_booked')}</Hint>
      )}
      {!pickup.isBooked && pickup.error && (
        <Hint className="text-red-700">
          <bdi>{pickup.error}</bdi>
        </Hint>
      )}
    </>
  )
}

interface RecipientValueProps {
  recipient: OrderShipmentRecipient
}

function RecipientValue({ recipient }: RecipientValueProps) {
  const { t, i18n } = useTranslation()
  const parts = [
    recipient.addressText,
    recipient.additionalDetails,
    recipient.district,
    localizedPair(recipient.cityNameEn, recipient.cityNameAr, i18n),
    recipient.postalCode,
    recipient.countryIsoCode,
  ].filter(Boolean)
  return (
    <>
      <span className="block">
        <bdi>{recipient.name}</bdi>
        {' · '}
        <bdi dir="ltr" className="tabular-nums">{recipient.phone}</bdi>
      </span>
      <Hint>
        {parts.map((part, index) => (
          <span key={index}>
            {index > 0 && t('reports:shipment.address_separator')}
            <bdi>{part}</bdi>
          </span>
        ))}
      </Hint>
    </>
  )
}

interface TrackingLogProps {
  events: OrderTrackingEvent[]
}

function TrackingLog({ events }: TrackingLogProps) {
  const { t } = useTranslation()
  const items: TimelineItem[] = events.map((event, index) => ({
    id: `${event.code}-${event.at}-${index}`,
    icon: event.location ? MapPin : Truck,
    tone: index === events.length - 1 ? 'info' : 'neutral',
    title: <bdi>{event.description}</bdi>,
    subtitle: (
      <>
        <bdi className="font-mono">{event.code}</bdi>
        {event.location && <> · <bdi>{event.location}</bdi></>}
        {event.status && (
          <> · {t(`shipping:status.${event.status}`, { defaultValue: event.status })}</>
        )}
        {event.comments && <bdi className="block">{event.comments}</bdi>}
      </>
    ),
    at: event.at,
  }))

  return (
    <details className="group rounded-lg border border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm font-medium text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {t('reports:shipment.log', { count: events.length })}
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-hover) ease-(--ease-default) group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <Timeline items={items} emptyLabel="" className="px-4 pt-1 pb-4" />
    </details>
  )
}

interface HintProps {
  children: ReactNode
  className?: string
}

function Hint({ children, className }: HintProps) {
  return <span className={cn('mt-1 block text-xs text-muted-foreground', className)}>{children}</span>
}
