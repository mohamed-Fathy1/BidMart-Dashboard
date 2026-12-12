import { Outlet, createFileRoute } from '@tanstack/react-router'

// Each child guards itself: the Aramex account needs `manage`, the rest `view`.
export const Route = createFileRoute('/_authed/shipping')({
  component: Outlet,
})
