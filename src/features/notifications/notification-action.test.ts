import { describe, expect, it } from 'vitest'
import { resolveDeepLink } from './notification-action'

describe('resolveDeepLink', () => {
  it('opens the financial order sheet for ORDER notifications', () => {
    expect(
      resolveDeepLink({ type: 'SHIPMENT_HANDLING_OVERDUE', action_type: 'ORDER', action_id: 'o-1' }),
    ).toEqual({ to: '/reports/financial', params: {}, search: { order: 'o-1' } })
  })

  it('sends shipping alerts without a target to the shipments list', () => {
    expect(
      resolveDeepLink({ type: 'SHIPMENT_RETURNED', action_type: null, action_id: null }),
    ).toEqual({ to: '/shipping/shipments', params: {} })
  })

  it('returns null for other notifications without a target', () => {
    expect(resolveDeepLink({ type: 'GENERAL', action_type: null, action_id: null })).toBeNull()
  })
})
