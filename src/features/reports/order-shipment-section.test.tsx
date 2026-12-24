import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { OrderDrilldown, OrderHistoryActor, OrderShipment } from '@/types/api'
import { OrderShipmentSection } from './order-shipment-section'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/shipment">{children}</a>,
}))

const shipment: OrderShipment = {
  id: 's1',
  carrier: 'Aramex',
  trackingNumber: '44012345678',
  trackingUrl: 'https://www.aramex.com/track?ShipmentNumber=44012345678',
  status: 'SHIPPED',
  statusLabel: 'Shipped',
  isDelivered: false,
  deliveredAt: null,
  lastTrackedAt: null,
  weightKg: 1.5,
  numberOfPieces: 1,
  pickup: null,
  handlingDeadlineAt: null,
  isLate: false,
  recipient: null,
  labelUrl: null,
  error: null,
  aramexCost: 23,
  otherOrders: [],
  trackingEvents: [],
}

function renderSection(
  patch: Partial<OrderShipment> | null,
  status: OrderDrilldown['status'] = 'SHIPPED',
  deliveredBy: OrderHistoryActor | null = null,
) {
  const onOpenOrder = vi.fn()
  const order = {
    status,
    money: { currencyCode: 'SAR' },
    statusHistory: [
      { step: 'DELIVERED', label: 'Delivered', at: '2026-12-25T10:00:00Z', by: deliveredBy, location: null },
    ],
    shipment: patch && { ...shipment, ...patch },
  } as OrderDrilldown
  render(<OrderShipmentSection order={order} onOpenOrder={onOpenOrder} />)
  return onOpenOrder
}

describe('OrderShipmentSection', () => {
  it('tells an unpaid order from one cancelled before it shipped', () => {
    renderSection(null, 'AWAITING_PAYMENT')
    expect(screen.getByText('reports:shipment.none')).toBeTruthy()
    renderSection(null, 'CANCELLED')
    expect(screen.getByText('reports:shipment.cancelled_before_shipping')).toBeTruthy()
  })

  it('shows a parcel as arrived when the buyer confirmed before the carrier did', () => {
    renderSection({ isDelivered: true }, 'DELIVERED', 'BUYER')
    expect(screen.getByText('reports:shipment.arrived')).toBeTruthy()
    expect(screen.getByText('reports:shipment.buyer_confirmed')).toBeTruthy()
    expect(screen.queryByText('reports:shipment.not_arrived')).toBeNull()
  })

  it('does not credit the buyer when the server cannot tell who confirmed', () => {
    renderSection({ isDelivered: true }, 'DELIVERED', null)
    expect(screen.getByText('reports:shipment.carrier_not_reported')).toBeTruthy()
    expect(screen.queryByText('reports:shipment.buyer_confirmed')).toBeNull()
  })

  it('keeps the seller carrier and number but no link on an order shipped before Aramex', () => {
    renderSection({ carrier: 'SMSA', trackingNumber: 'SM-1', trackingUrl: null })
    expect(screen.getByText('SMSA')).toBeTruthy()
    expect(screen.getByText('SM-1')).toBeTruthy()
    expect(screen.queryByText('reports:shipment.track')).toBeNull()
  })

  it('shows why Aramex refused the parcel', () => {
    renderSection({ status: 'CREATION_FAILED', error: 'Invalid city name' })
    expect(screen.getByText('Invalid city name')).toBeTruthy()
  })

  it('opens another order of the same parcel', () => {
    const onOpenOrder = renderSection({
      otherOrders: [
        { orderId: 'o2', orderNumber: 'BM-98A8CF90', status: 'SHIPPED', statusLabel: 'Shipped' },
      ],
    })
    fireEvent.click(screen.getByRole('button', { name: 'BM-98A8CF90' }))
    expect(onOpenOrder).toHaveBeenCalledWith('o2')
  })
})
