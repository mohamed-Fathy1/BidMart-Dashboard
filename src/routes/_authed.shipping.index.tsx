import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/shipping/')({
  beforeLoad: () => {
    throw redirect({ to: '/shipping/shipments' })
  },
})
