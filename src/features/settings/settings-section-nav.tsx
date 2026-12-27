import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Banknote, Phone, Share2, Timer, Truck, UserX, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSectionScroll } from '@/features/settings/use-section-scroll'
import { SETTINGS_SECTIONS, type SettingsSection } from '@/features/settings/settings-sections'

const SECTION_ICONS: Record<SettingsSection, LucideIcon> = {
  financial: Banknote,
  shipping: Truck,
  payment_windows: Timer,
  auto_deactivation: UserX,
  contact: Phone,
  social: Share2,
}

interface SettingsSectionNavProps {
  section: SettingsSection
  dirtySections: ReadonlySet<SettingsSection>
  errorSections: ReadonlySet<SettingsSection>
  onSectionChange: (section: SettingsSection) => void
}

/** Stays in place while the form scrolls: a list beside it from `lg` up, a row above it below that. */
export function SettingsSectionNav({
  section: requested,
  dirtySections,
  errorSections,
  onSectionChange,
}: SettingsSectionNavProps) {
  const { t } = useTranslation()
  const { active, selectSection } = useSectionScroll(requested, onSectionChange)
  const navRef = useRef<HTMLElement>(null)

  // Scrolls only the row itself. `scrollIntoView` would also cancel a smooth scroll of the page.
  useEffect(() => {
    const nav = navRef.current
    const item = nav?.querySelector('[aria-current]')
    if (!nav || !item) return
    const navBox = nav.getBoundingClientRect()
    const itemBox = item.getBoundingClientRect()
    const navCenter = navBox.left + navBox.width / 2
    nav.scrollBy({ left: itemBox.left + itemBox.width / 2 - navCenter })
  }, [active])

  return (
    <nav
      ref={navRef}
      aria-label={t('settings:system.sections_aria')}
      className="sticky -top-4 z-(--z-sticky) -mx-4 overflow-x-auto border-b border-border bg-card px-4 py-2 sm:-top-6 sm:-mx-6 sm:px-6 lg:top-0 lg:mx-0 lg:w-56 lg:shrink-0 lg:self-start lg:overflow-visible lg:border-b-0 lg:p-0"
    >
      <ul className="flex w-max gap-1 lg:w-full lg:flex-col">
        {SETTINGS_SECTIONS.map((section) => {
          const Icon = SECTION_ICONS[section]
          const hasError = errorSections.has(section)
          const isDirty = dirtySections.has(section)
          return (
            <li key={section}>
              <button
                type="button"
                aria-current={section === active ? 'location' : undefined}
                onClick={() => selectSection(section)}
                className={cn(
                  'flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm font-medium whitespace-nowrap outline-none transition-colors duration-(--duration-hover) ease-(--ease-default) focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  section === active
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                {t(`settings:system.sections.${section}.title`)}
                {(hasError || isDirty) && (
                  <>
                    <span
                      aria-hidden
                      className={cn(
                        'ms-auto size-1.5 shrink-0 rounded-full',
                        hasError ? 'bg-destructive' : 'bg-primary',
                      )}
                    />
                    <span className="sr-only">
                      {t(hasError ? 'settings:system.section_error' : 'settings:system.actions.unsaved')}
                    </span>
                  </>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
