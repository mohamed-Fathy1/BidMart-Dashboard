import { useQuery, useQueryClient } from '@tanstack/react-query'
import { extractApiErrorCode } from '@/lib/axios'
import { createResourceKeys } from '@/lib/query-keys'
import { useResourceMutation } from '@/lib/use-resource-mutation'
import type { Country, Paginated } from '@/types/api'
import {
  listCountries,
  findCountry,
  createCountry,
  updateCountry,
  deleteCountry,
  toggleCountryEnabled,
  listRegions,
  createRegion,
  updateRegion,
  deleteRegion,
  type ListCountriesParams,
  type CreateCountryPayload,
  type UpdateCountryPayload,
  type RegionKind,
  type CreateRegionPayload,
  type UpdateRegionPayload,
} from '@/features/countries/countries.api'

export const countryKeys = createResourceKeys<ListCountriesParams>('countries')

const regionKeys = (countryId: string, kind: RegionKind) =>
  [...countryKeys.detail(countryId), kind] as const

const COUNTRY_DELETE_ERROR_CODES: Record<string, string> = {
  COUNTRY_HAS_LINKED_USERS: 'countries:errors.has_linked_users',
  COUNTRY_HAS_LINKED_STORES: 'countries:errors.has_linked_stores',
  COUNTRY_HAS_LINKED_BANKS: 'countries:errors.has_linked_banks',
}

const COUNTRY_SAVE_ERROR_CODES: Record<string, string> = {
  CONFLICT: 'countries:errors.conflict',
}

/** Server `error.code`s reported under a form field instead of a toast. */
const COUNTRY_FIELD_ERRORS = {
  COUNTRY_SHIPPING_CODE_REQUIRED: {
    field: 'iso2Code',
    messageKey: 'countries:errors.iso2_required_for_shipping',
  },
} as const satisfies Record<string, { field: CountryFormField; messageKey: string }>

export type CountryFormField = 'iso2Code'
export type OnCountryFieldError = (field: CountryFormField, messageKey: string) => void

function reportCountryFieldError(error: unknown, onFieldError: OnCountryFieldError) {
  const code = extractApiErrorCode(error)
  const hit = code ? COUNTRY_FIELD_ERRORS[code as keyof typeof COUNTRY_FIELD_ERRORS] : undefined
  if (hit) onFieldError(hit.field, hit.messageKey)
}

export function useCountriesQuery(params: ListCountriesParams) {
  return useQuery({
    queryKey: countryKeys.list(params),
    queryFn: () => listCountries(params),
  })
}

/** Seeds from any cached list page so the header renders before the scan finishes. */
export function useCountryQuery(id: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: countryKeys.detail(id),
    queryFn: () => findCountry(id),
    placeholderData: () =>
      queryClient
        .getQueriesData<Paginated<Country>>({ queryKey: countryKeys.lists() })
        .flatMap(([, page]) => page?.data ?? [])
        .find((c) => c.id === id),
  })
}

export function useCreateCountryMutation(onFieldError: OnCountryFieldError) {
  return useResourceMutation({
    mutationFn: (payload: CreateCountryPayload) => createCountry(payload),
    invalidate: [countryKeys.all],
    successKey: 'countries:actions.create_success',
    errorKey: 'countries:errors.create_failed',
    errorKeyByCode: COUNTRY_SAVE_ERROR_CODES,
    silentCodes: Object.keys(COUNTRY_FIELD_ERRORS),
    onError: (error) => reportCountryFieldError(error, onFieldError),
  })
}

export function useUpdateCountryMutation(onFieldError: OnCountryFieldError) {
  return useResourceMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCountryPayload }) =>
      updateCountry(id, payload),
    invalidate: [countryKeys.all],
    successKey: 'countries:actions.update_success',
    errorKey: 'countries:errors.update_failed',
    errorKeyByCode: COUNTRY_SAVE_ERROR_CODES,
    silentCodes: Object.keys(COUNTRY_FIELD_ERRORS),
    onError: (error) => reportCountryFieldError(error, onFieldError),
  })
}

export function useToggleCountryMutation() {
  return useResourceMutation({
    mutationFn: (id: string) => toggleCountryEnabled(id),
    invalidate: [countryKeys.all],
    successKey: 'countries:actions.toggle_success',
    errorKey: 'countries:errors.toggle_failed',
  })
}

export function useDeleteCountryMutation() {
  return useResourceMutation({
    mutationFn: (id: string) => deleteCountry(id),
    invalidate: [countryKeys.all],
    successKey: 'countries:actions.delete_success',
    errorKey: 'countries:errors.delete_failed',
    errorKeyByCode: COUNTRY_DELETE_ERROR_CODES,
  })
}

/* ------------------------------------------------------------------ */
/*  Cities and states                                                   */
/* ------------------------------------------------------------------ */

export const REGION_IN_USE_CODES = ['CITY_IN_USE', 'STATE_IN_USE'] as const

const REGION_SAVE_ERROR_CODES: Record<string, string> = {
  CONFLICT: 'countries:regions.errors.conflict',
  RESOURCE_NOT_FOUND: 'countries:regions.errors.not_found',
}

export function useRegionsQuery(countryId: string, kind: RegionKind) {
  return useQuery({
    queryKey: regionKeys(countryId, kind),
    queryFn: () => listRegions(countryId, kind),
  })
}

export function useCreateRegionMutation(countryId: string, kind: RegionKind) {
  return useResourceMutation({
    mutationFn: (payload: CreateRegionPayload) => createRegion(countryId, kind, payload),
    invalidate: [regionKeys(countryId, kind)],
    successKey: `countries:regions.${kind}.create_success`,
    errorKey: `countries:regions.${kind}.save_failed`,
    errorKeyByCode: REGION_SAVE_ERROR_CODES,
  })
}

export function useUpdateRegionMutation(countryId: string, kind: RegionKind) {
  return useResourceMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRegionPayload }) =>
      updateRegion(kind, id, payload),
    invalidate: [regionKeys(countryId, kind)],
    successKey: `countries:regions.${kind}.update_success`,
    errorKey: `countries:regions.${kind}.save_failed`,
    errorKeyByCode: REGION_SAVE_ERROR_CODES,
  })
}

/** In-use codes stay silent; the caller toasts them with a deactivate action. */
export function useDeleteRegionMutation(countryId: string, kind: RegionKind) {
  return useResourceMutation({
    mutationFn: (id: string) => deleteRegion(kind, id),
    invalidate: [regionKeys(countryId, kind)],
    successKey: `countries:regions.${kind}.delete_success`,
    errorKey: `countries:regions.${kind}.delete_failed`,
    silentCodes: REGION_IN_USE_CODES,
  })
}
