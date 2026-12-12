import { api } from '@/lib/axios'
import {
  unwrap,
  unwrapPaginated,
  type ApiEnvelope,
  type Country,
  type CountryRegion,
  type Paginated,
} from '@/types/api'

/** Toggle endpoint accepts both camel + snake case from older deployments. */
function unwrapTogglePayload(body: unknown): { isEnabled: boolean } {
  const inner = unwrap(body as ApiEnvelope<unknown> | unknown) as Record<string, unknown> | null
  if (inner && typeof inner === 'object') {
    if (typeof inner.isEnabled === 'boolean') return { isEnabled: inner.isEnabled }
    if (typeof inner.is_enabled === 'boolean') return { isEnabled: inner.is_enabled }
  }
  throw new Error('Invalid toggle response')
}

/* ------------------------------------------------------------------ */
/*  Query params                                                       */
/* ------------------------------------------------------------------ */

export interface ListCountriesParams {
  /** Search by name (EN or AR). */
  search?: string
  isEnabled?: boolean
  page?: number
  limit?: number
}

/* ------------------------------------------------------------------ */
/*  Mutation payloads                                                   */
/* ------------------------------------------------------------------ */

export interface CreateCountryPayload {
  name_en: string
  name_ar: string
  iso_code: string
  image_url: string
  is_enabled?: boolean
  sort_order?: number
  iso2_code?: string
  is_shipping_enabled?: boolean
  postal_code_required?: boolean
  state_required?: boolean
}

export interface UpdateCountryPayload {
  name_en?: string
  name_ar?: string
  image_url?: string
  is_enabled?: boolean
  sort_order?: number
  iso2_code?: string
  is_shipping_enabled?: boolean
  postal_code_required?: boolean
  state_required?: boolean
}

/** Cities and states share one shape and one set of endpoints, keyed by this segment. */
export type RegionKind = 'cities' | 'states'

export interface CreateRegionPayload {
  name_en: string
  name_ar: string
  is_active?: boolean
  sort_order?: number
}

export type UpdateRegionPayload = Partial<CreateRegionPayload>

/* ------------------------------------------------------------------ */
/*  API functions                                                      */
/* ------------------------------------------------------------------ */

export async function listCountries(
  params: ListCountriesParams,
): Promise<Paginated<Country>> {
  const res = await api.get<ApiEnvelope<Country[]>>('/admin/countries', { params })
  return unwrapPaginated(res.data)
}

const COUNTRY_SCAN_PAGE_SIZE = 100

/**
 * There is no `GET /admin/countries/{id}`, so walk the list (max page size 100)
 * until the id turns up. Returns `null` when no page has it.
 */
export async function findCountry(id: string): Promise<Country | null> {
  for (let page = 1; ; page++) {
    const { data, meta } = await listCountries({ page, limit: COUNTRY_SCAN_PAGE_SIZE })
    const hit = data.find((c) => c.id === id)
    if (hit) return hit
    if (data.length === 0 || page >= meta.totalPages) return null
  }
}

export async function createCountry(payload: CreateCountryPayload): Promise<Country> {
  const res = await api.post<ApiEnvelope<Country> | Country>('/admin/countries', payload)
  return unwrap(res.data)
}

export async function updateCountry(
  id: string,
  payload: UpdateCountryPayload,
): Promise<Country> {
  const res = await api.patch<ApiEnvelope<Country> | Country>(`/admin/countries/${id}`, payload)
  return unwrap(res.data)
}

export async function deleteCountry(id: string): Promise<void> {
  await api.delete(`/admin/countries/${id}`)
}

/** PATCH …/toggle — toggles `is_enabled` for registration dropdown visibility. */
export async function toggleCountryEnabled(id: string): Promise<{ isEnabled: boolean }> {
  const res = await api.patch<unknown>(`/admin/countries/${id}/toggle`)
  return unwrapTogglePayload(res.data)
}

/* ------------------------------------------------------------------ */
/*  Cities and states                                                   */
/* ------------------------------------------------------------------ */

/** Not paginated; includes inactive rows. */
export async function listRegions(countryId: string, kind: RegionKind): Promise<CountryRegion[]> {
  const res = await api.get<ApiEnvelope<CountryRegion[]> | CountryRegion[]>(
    `/admin/countries/${countryId}/${kind}`,
  )
  return unwrap(res.data)
}

export async function createRegion(
  countryId: string,
  kind: RegionKind,
  payload: CreateRegionPayload,
): Promise<CountryRegion> {
  const res = await api.post<ApiEnvelope<CountryRegion> | CountryRegion>(
    `/admin/countries/${countryId}/${kind}`,
    payload,
  )
  return unwrap(res.data)
}

export async function updateRegion(
  kind: RegionKind,
  id: string,
  payload: UpdateRegionPayload,
): Promise<CountryRegion> {
  const res = await api.patch<ApiEnvelope<CountryRegion> | CountryRegion>(
    `/admin/countries/${kind}/${id}`,
    payload,
  )
  return unwrap(res.data)
}

export async function deleteRegion(kind: RegionKind, id: string): Promise<void> {
  await api.delete(`/admin/countries/${kind}/${id}`)
}
