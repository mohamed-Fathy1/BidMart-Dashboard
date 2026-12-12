import type { AdminNotification } from '@/types/api'

export interface DeepLink {
  to: string
  params: Record<string, string>
  search?: Record<string, string>
}

/** Shipping alerts whose `action_id` can be null; the response carries no shipment id. */
const SHIPPING_ALERT_TYPES: ReadonlySet<AdminNotification['type']> = new Set([
  'SHIPMENT_CREATION_FAILED',
  'SHIPMENT_HANDLING_OVERDUE',
  'SHIPMENT_RETURNED',
  'SHIPPING_CASE_OPENED',
])

/**
 * Maps an admin notification to a dashboard route. Returns `null` when the
 * notification has no target or its type has no page yet.
 */
export function resolveDeepLink(
  item: Pick<AdminNotification, 'type' | 'action_type' | 'action_id'>,
): DeepLink | null {
  const { type, action_type: actionType, action_id: actionId } = item
  if (!actionType || !actionId) {
    return SHIPPING_ALERT_TYPES.has(type) ? { to: '/shipping/shipments', params: {} } : null
  }
  switch (actionType) {
    case 'SELLER':
      return { to: '/providers/$storeId', params: { storeId: actionId } }
    case 'USER':
      return { to: '/users/$userId', params: { userId: actionId } }
    case 'SUPPORT':
      return { to: '/support-tickets/$ticketId', params: { ticketId: actionId } }
    case 'COMPLAINT':
      return { to: '/complaints/$complaintId', params: { complaintId: actionId } }
    case 'SETTLEMENT':
      return { to: '/withdrawals/$id', params: { id: actionId } }
    case 'ORDER':
      // No admin order page exists; the financial report's drill-down sheet is the only order view.
      return { to: '/reports/financial', params: {}, search: { order: actionId } }
    default:
      return null
  }
}
