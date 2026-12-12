import type { AdminNotification } from '@/types/api'

export interface DeepLink {
  to: string
  params: Record<string, string>
  search?: Record<string, string>
}

/**
 * Shipping alerts open the shipping pages, which their recipients (shipments
 * permissions) can see. The financial report needs `reports.view`, and the
 * response carries no shipment id, so each type opens its filtered list.
 */
const SHIPPING_ALERT_LINKS: Partial<Record<AdminNotification['type'], DeepLink>> = {
  SHIPMENT_CREATION_FAILED: {
    to: '/shipping/shipments',
    params: {},
    search: { status: 'CREATION_FAILED' },
  },
  SHIPMENT_HANDLING_OVERDUE: { to: '/shipping/shipments', params: {}, search: { status: 'OPEN' } },
  SHIPMENT_RETURNED: {
    to: '/shipping/shipments',
    params: {},
    search: { status: 'RETURNED_TO_SELLER' },
  },
  SHIPPING_CASE_OPENED: { to: '/shipping/cases', params: {}, search: { status: 'OPEN' } },
}

/**
 * Maps an admin notification to a dashboard route. Returns `null` when the
 * notification has no target or its type has no page yet.
 */
export function resolveDeepLink(
  item: Pick<AdminNotification, 'type' | 'action_type' | 'action_id'>,
): DeepLink | null {
  const { type, action_type: actionType, action_id: actionId } = item
  const shippingLink = SHIPPING_ALERT_LINKS[type]
  if (shippingLink) return shippingLink
  if (!actionType || !actionId) return null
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
