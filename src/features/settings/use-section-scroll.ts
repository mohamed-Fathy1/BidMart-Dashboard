import { useCallback, useEffect, useRef } from 'react'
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

/**
 * Keeps the active section and the scroll position of `<main>` in step. Scrolling reports the
 * section in view; a section that arrives any other way (link, reload, click) is scrolled to.
 */
export function useSectionScroll(
  section: SettingsSection,
  onSectionChange: (section: SettingsSection) => void,
  ready: boolean,
) {
  const shownRef = useRef<SettingsSection>(SETTINGS_SECTIONS[0])
  // Set while a chosen section scrolls into place, so the ones it passes are not reported.
  const lockedRef = useRef(false)

  const scrollToSection = useCallback((target: SettingsSection, smooth: boolean) => {
    lockedRef.current = true
    shownRef.current = target
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document
      .getElementById(sectionElementId(target))
      ?.scrollIntoView({ block: 'start', behavior: smooth && !reduceMotion ? 'smooth' : 'auto' })
  }, [])

  useEffect(() => {
    if (ready && section !== shownRef.current) scrollToSection(section, false)
  }, [ready, section, scrollToSection])

  useEffect(() => {
    if (!ready) return
    const scroller = document
      .getElementById(sectionElementId(SETTINGS_SECTIONS[0]))
      ?.closest('main')
    if (!scroller) return

    const unlock = () => {
      lockedRef.current = false
    }
    const onScroll = () => {
      if (lockedRef.current) return
      const current = sectionInView(scroller)
      if (current === shownRef.current) return
      shownRef.current = current
      onSectionChange(current)
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    for (const type of USER_SCROLL_EVENTS)
      scroller.addEventListener(type, unlock, { passive: true })
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      for (const type of USER_SCROLL_EVENTS) scroller.removeEventListener(type, unlock)
    }
  }, [ready, onSectionChange])

  return useCallback(
    (target: SettingsSection) => {
      scrollToSection(target, true)
      onSectionChange(target)
    },
    [scrollToSection, onSectionChange],
  )
}
