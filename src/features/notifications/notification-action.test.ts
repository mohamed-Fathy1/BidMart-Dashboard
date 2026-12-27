import { describe, expect, it } from 'vitest'
import { resolveDeepLink } from './notification-action'

describe('resolveDeepLink', () => {
  it('opens the financial order sheet for other ORDER notifications', () => {
    expect(resolveDeepLink({ type: 'GENERAL', action_type: 'ORDER', action_id: 'o-1' })).toEqual({
      to: '/reports/financial',
      params: {},
      search: { order: 'o-1' },
    })
  })

  it('sends shipping alerts to the filtered shipping page even when they name an order', () => {
    expect(
      resolveDeepLink({ type: 'SHIPMENT_HANDLING_OVERDUE', action_type: 'ORDER', action_id: 'o-1' }),
    ).toEqual({ to: '/shipping/shipments', params: {}, search: { status: 'OPEN' } })
    expect(
      resolveDeepLink({ type: 'SHIPMENT_RETURNED', action_type: null, action_id: null }),
    ).toEqual({ to: '/shipping/shipments', params: {}, search: { status: 'RETURNED_TO_SELLER' } })
    expect(
      resolveDeepLink({ type: 'SHIPPING_CASE_OPENED', action_type: 'ORDER', action_id: 'o-1' }),
    ).toEqual({ to: '/shipping/cases', params: {}, search: { status: 'OPEN' } })
  })

  it('opens the buyer profile and Seller Details for automatic deactivations', () => {
    expect(
      resolveDeepLink({ type: 'BUYER_AUTO_DEACTIVATED', action_type: 'USER', action_id: 'u-1' }),
    ).toEqual({ to: '/users/$userId', params: { userId: 'u-1' } })
    expect(
      resolveDeepLink({ type: 'SELLER_AUTO_DEACTIVATED', action_type: 'SELLER', action_id: 's-1' }),
    ).toEqual({ to: '/providers/$storeId', params: { storeId: 's-1' } })
  })

  it('returns null for other notifications without a target', () => {
    expect(resolveDeepLink({ type: 'GENERAL', action_type: null, action_id: null })).toBeNull()
  })
})
