export const SETTINGS_SECTIONS = [
  'financial',
  'shipping',
  'payment_windows',
  'auto_deactivation',
  'contact',
  'social',
] as const

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]
