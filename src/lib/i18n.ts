import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import { numberLocale } from '@/lib/locale'

import arCommon from '@/locales/ar/common.json'
import arComponents from '@/locales/ar/components.json'
import arShell from '@/locales/ar/shell.json'
import arUsers from '@/locales/ar/users.json'
import arCountries from '@/locales/ar/countries.json'
import arCategories from '@/locales/ar/categories.json'
import arProviders from '@/locales/ar/providers.json'
import arRoles from '@/locales/ar/roles.json'
import arAdmins from '@/locales/ar/admins.json'
import arProfile from '@/locales/ar/profile.json'
import arComplaints from '@/locales/ar/complaints.json'
import arSupportTickets from '@/locales/ar/support-tickets.json'
import arSettings from '@/locales/ar/settings.json'
import arComplaintTypes from '@/locales/ar/complaint-types.json'
import arBanks from '@/locales/ar/banks.json'
import arWithdrawals from '@/locales/ar/withdrawals.json'
import arWallet from '@/locales/ar/wallet.json'
import arNotifications from '@/locales/ar/notifications.json'
import arShows from '@/locales/ar/shows.json'
import arOverview from '@/locales/ar/overview.json'
import arReports from '@/locales/ar/reports.json'
import arShipping from '@/locales/ar/shipping.json'
import enCommon from '@/locales/en/common.json'
import enComponents from '@/locales/en/components.json'
import enShell from '@/locales/en/shell.json'
import enUsers from '@/locales/en/users.json'
import enCountries from '@/locales/en/countries.json'
import enCategories from '@/locales/en/categories.json'
import enProviders from '@/locales/en/providers.json'
import enRoles from '@/locales/en/roles.json'
import enAdmins from '@/locales/en/admins.json'
import enProfile from '@/locales/en/profile.json'
import enComplaints from '@/locales/en/complaints.json'
import enSupportTickets from '@/locales/en/support-tickets.json'
import enSettings from '@/locales/en/settings.json'
import enComplaintTypes from '@/locales/en/complaint-types.json'
import enBanks from '@/locales/en/banks.json'
import enWithdrawals from '@/locales/en/withdrawals.json'
import enWallet from '@/locales/en/wallet.json'
import enNotifications from '@/locales/en/notifications.json'
import enShows from '@/locales/en/shows.json'
import enOverview from '@/locales/en/overview.json'
import enReports from '@/locales/en/reports.json'
import enShipping from '@/locales/en/shipping.json'

const STORAGE_KEY = 'bidmart-lang'

function getStoredLanguage(): string {
  return localStorage.getItem(STORAGE_KEY) ?? 'ar'
}

function setDocumentDirection(lng: string) {
  const dir = lng === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.setAttribute('dir', dir)
  document.documentElement.setAttribute('lang', lng)
}

i18n.use(initReactI18next).init({
  resources: {
    ar: { common: arCommon, components: arComponents, shell: arShell, users: arUsers, countries: arCountries, categories: arCategories, providers: arProviders, roles: arRoles, admins: arAdmins, profile: arProfile, complaints: arComplaints, supportTickets: arSupportTickets, settings: arSettings, 'complaint-types': arComplaintTypes, banks: arBanks, withdrawals: arWithdrawals, wallet: arWallet, notifications: arNotifications, shows: arShows, overview: arOverview, reports: arReports, shipping: arShipping },
    en: { common: enCommon, components: enComponents, shell: enShell, users: enUsers, countries: enCountries, categories: enCategories, providers: enProviders, roles: enRoles, admins: enAdmins, profile: enProfile, complaints: enComplaints, supportTickets: enSupportTickets, settings: enSettings, 'complaint-types': enComplaintTypes, banks: enBanks, withdrawals: enWithdrawals, wallet: enWallet, notifications: enNotifications, shows: enShows, overview: enOverview, reports: enReports, shipping: enShipping },
  },
  lng: getStoredLanguage(),
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'components', 'shell', 'users', 'countries', 'categories', 'providers', 'roles', 'admins', 'profile', 'complaints', 'supportTickets', 'settings', 'complaint-types', 'banks', 'withdrawals', 'wallet', 'notifications', 'shows', 'overview', 'reports', 'shipping'],
  interpolation: { escapeValue: false },
})

/**
 * Override i18next's built-in `number` formatter so `{{count, number}}` uses the
 * same locale rule as `format.number`. The built-in resolves the bare language
 * (`ar`), which yields Latin digits; `numberLocale` maps it to `ar-SA` so a count
 * inside a sentence matches every other number on the page.
 */
i18n.services.formatter?.add('number', (value, lng) =>
  typeof value === 'number'
    ? new Intl.NumberFormat(numberLocale(lng ?? 'en')).format(value)
    : String(value),
)

setDocumentDirection(i18n.language)

i18n.on('languageChanged', (lng) => {
  localStorage.setItem(STORAGE_KEY, lng)
  setDocumentDirection(lng)
})

export { i18n }
