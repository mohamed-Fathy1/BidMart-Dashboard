import { useCallback, useEffect, useRef, useState } from 'react'
import { SETTINGS_SECTIONS, type SettingsSection } from '@/features/settings/settings-sections'

export const sectionElementId = (section: SettingsSection) => `settings-${section}`

const USER_SCROLL_EVENTS = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const

/**
 * Section at the reading line. The line moves from the top of the view to the bottom as the page
 * scrolls, so the short sections at the end get their turn although they never reach the top.
 */
function sectionInView(scroller: HTMLElement): SettingsSection {
  const range = scroller.scrollHeight - scroller.clientHeight
  const progress = range > 0 ? scroller.scrollTop / range : 0
  const line = scroller.getBoundingClientRect().top + progress * scroller.clientHeight
  let current: SettingsSection = SETTINGS_SECTIONS[0]
  for (const section of SETTINGS_SECTIONS) {
    const element = document.getElementById(sectionElementId(section))
    if (element && element.getBoundingClientRect().top <= line) current = section
  }
  return current
}

const SCROLL_SETTLE_MS = 150

/**
 * Keeps the active section and the scroll position of `<main>` in step. Call it from the section
 * list, not the page: `active` changes mid-scroll, and re-rendering the whole form then drops
 * frames. `onSectionChange` re-renders the page, so it waits until scrolling stops.
 */
export function useSectionScroll(
  section: SettingsSection,
  onSectionChange: (section: SettingsSection) => void,
) {
  const [active, setActive] = useState<SettingsSection>(SETTINGS_SECTIONS[0])
  const activeRef = useRef(active)
  // The last section this hook reported or scrolled to. Any other `section` came from outside.
  const reportedRef = useRef(active)
  // Set while a chosen section scrolls into place, so the ones it passes are not highlighted.
  const lockedRef = useRef(false)

  const activate = useCallback((next: SettingsSection) => {
    if (next === activeRef.current) return
    activeRef.current = next
    setActive(next)
  }, [])

  const scrollToSection = useCallback(
    (target: SettingsSection, smooth: boolean) => {
      lockedRef.current = true
      activate(target)
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document
        .getElementById(sectionElementId(target))
        ?.scrollIntoView({ block: 'start', behavior: smooth && !reduceMotion ? 'smooth' : 'auto' })
    },
    [activate],
  )

  useEffect(() => {
    if (section === reportedRef.current) return
    reportedRef.current = section
    scrollToSection(section, false)
  }, [section, scrollToSection])

  useEffect(() => {
    const scroller = document
      .getElementById(sectionElementId(SETTINGS_SECTIONS[0]))
      ?.closest('main')
    if (!scroller) return

    let settleTimer: number | undefined
    const report = () => {
      if (activeRef.current === reportedRef.current) return
      reportedRef.current = activeRef.current
      onSectionChange(activeRef.current)
    }
    const onScroll = () => {
      window.clearTimeout(settleTimer)
      settleTimer = window.setTimeout(report, SCROLL_SETTLE_MS)
      if (!lockedRef.current) activate(sectionInView(scroller))
    }
    const unlock = () => {
      lockedRef.current = false
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    for (const type of USER_SCROLL_EVENTS)
      scroller.addEventListener(type, unlock, { passive: true })
    return () => {
      window.clearTimeout(settleTimer)
      scroller.removeEventListener('scroll', onScroll)
      for (const type of USER_SCROLL_EVENTS) scroller.removeEventListener(type, unlock)
    }
  }, [activate, onSectionChange])

  const selectSection = useCallback(
    (target: SettingsSection) => scrollToSection(target, true),
    [scrollToSection],
  )

  return { active, selectSection }
}
