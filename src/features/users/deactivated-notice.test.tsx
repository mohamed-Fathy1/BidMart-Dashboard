import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/features/auth/auth.store'
import { DeactivatedNotice } from './deactivated-notice'

const NO_PERMISSION = 'users:deactivated_notice.no_permission'
const STORE_BLOCKED = 'users:deactivated_notice.store_blocked'

describe('DeactivatedNotice', () => {
  beforeEach(() => {
    useAuthStore.setState({ permissions: ['admin:users:activate'] })
  })

  it('shows neither extra line when the admin can activate and the store is open', () => {
    render(<DeactivatedNotice isSeller />)
    expect(screen.getByText('users:deactivated_notice.seller')).toBeTruthy()
    expect(screen.queryByText(NO_PERMISSION)).toBeNull()
    expect(screen.queryByText(STORE_BLOCKED)).toBeNull()
  })

  it('tells an admin without the activate permission to ask someone who has it', () => {
    useAuthStore.setState({ permissions: ['admin:providers:view'] })
    render(<DeactivatedNotice isSeller />)
    expect(screen.getByText(NO_PERMISSION)).toBeTruthy()
  })

  it('says when the store is blocked too', () => {
    render(<DeactivatedNotice isSeller isStoreBlocked />)
    expect(screen.getByText(STORE_BLOCKED)).toBeTruthy()
  })
})
