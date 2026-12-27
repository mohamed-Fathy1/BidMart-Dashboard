import { useCallback } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { SETTINGS_SECTIONS, type SettingsSection } from '@/features/settings/settings-sections'
import { SystemSettingsPage } from '@/features/settings/system-settings-page'
import { readEnum } from '@/lib/list-search'

export interface SystemSettingsSearch {
  section?: SettingsSection
}

export const Route = createFileRoute('/_authed/settings/')({
  validateSearch: (search: Record<string, unknown>): SystemSettingsSearch => ({
    section: readEnum(search.section, SETTINGS_SECTIONS),
  }),
  component: SettingsIndexRoute,
})

function SettingsIndexRoute() {
  const { section } = Route.useSearch()
  const navigate = Route.useNavigate()
  const handleSectionChange = useCallback(
    (next: SettingsSection) =>
      void navigate({ search: { section: next }, replace: true, resetScroll: false }),
    [navigate],
  )
  return (
    <SystemSettingsPage
      section={section ?? 'financial'}
      onSectionChange={handleSectionChange}
    />
  )
}
