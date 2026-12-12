import { api } from '@/lib/axios'
import {
  unwrap,
  unwrapPaginated,
  type AramexCredentials,
  type AramexCredentialsStatus,
  type AramexEnvironment,
  type ApiEnvelope,
  type Paginated,
  type ShipmentDetail,
  type ShipmentLabel,
  type ShipmentListItem,
  type ShipmentStatus,
  type ShipmentStatusMapping,
  type ShippingCase,
  type ShippingCaseStatus,
  type WeightChargeResult,
} from '@/types/api'

export interface ListShipmentsParams {
  /** Exact tracking number or part of an order reference. Max 50 chars. */
  search?: string
  status?: ShipmentStatus
  /** `YYYY-MM-DD`, inclusive (UTC). */
  from?: string
  /** `YYYY-MM-DD`, inclusive (UTC). */
  to?: string
  countryIso2?: string
  page?: number
  limit?: number
}

export interface ListShippingCasesParams {
  status?: ShippingCaseStatus
  page?: number
  limit?: number
}

export interface WeightDiscrepancyPayload {
  chargedWeightKg: number
  amount: number
  note: string
}

export interface ResolveShippingCasePayload {
  refundToBuyer: number
  refundToSeller: number
  note: string
}

export interface StatusMappingPayload {
  status: ShipmentStatus
  description: string
}

export interface SaveAramexCredentialsPayload {
  environment: AramexEnvironment
  /** Omit to switch the environment only. */
  credentials?: AramexCredentials
}

export async function listShipments(
  params: ListShipmentsParams,
): Promise<Paginated<ShipmentListItem>> {
  const res = await api.get<ApiEnvelope<ShipmentListItem[]>>('/admin/shipments', { params })
  return unwrapPaginated(res.data)
}

export async function getShipment(id: string): Promise<ShipmentDetail> {
  const res = await api.get<ApiEnvelope<ShipmentDetail>>(`/admin/shipments/${id}`)
  return unwrap(res.data)
}

export async function getShipmentLabel(id: string): Promise<ShipmentLabel> {
  const res = await api.get<ApiEnvelope<ShipmentLabel>>(`/admin/shipments/${id}/label`)
  return unwrap(res.data)
}

export async function retryShipment(id: string): Promise<ShipmentDetail> {
  const res = await api.post<ApiEnvelope<ShipmentDetail>>(`/admin/shipments/${id}/retry`)
  return unwrap(res.data)
}

export async function refreshShipmentTracking(id: string): Promise<ShipmentDetail> {
  const res = await api.post<ApiEnvelope<ShipmentDetail>>(
    `/admin/shipments/${id}/refresh-tracking`,
  )
  return unwrap(res.data)
}

export async function simulateShipmentTracking(
  id: string,
  updateCode: string,
): Promise<ShipmentDetail> {
  const res = await api.post<ApiEnvelope<ShipmentDetail>>(
    `/admin/shipments/${id}/simulate-tracking`,
    { updateCode },
  )
  return unwrap(res.data)
}

export async function chargeWeightDiscrepancy(
  id: string,
  payload: WeightDiscrepancyPayload,
): Promise<WeightChargeResult> {
  const res = await api.post<ApiEnvelope<WeightChargeResult>>(
    `/admin/shipments/${id}/weight-discrepancy`,
    payload,
  )
  return unwrap(res.data)
}

export async function listStatusMappings(): Promise<ShipmentStatusMapping[]> {
  const res = await api.get<ApiEnvelope<ShipmentStatusMapping[]>>(
    '/admin/shipping/status-mappings',
  )
  return unwrap(res.data)
}

export async function saveStatusMapping(
  code: string,
  payload: StatusMappingPayload,
): Promise<ShipmentStatusMapping> {
  const res = await api.put<ApiEnvelope<ShipmentStatusMapping>>(
    `/admin/shipping/status-mappings/${encodeURIComponent(code)}`,
    payload,
  )
  return unwrap(res.data)
}

export async function listShippingCases(
  params: ListShippingCasesParams,
): Promise<Paginated<ShippingCase>> {
  const res = await api.get<ApiEnvelope<ShippingCase[]>>('/admin/shipping-cases', { params })
  return unwrapPaginated(res.data)
}

export async function resolveShippingCase(
  id: string,
  payload: ResolveShippingCasePayload,
): Promise<ShippingCase> {
  const res = await api.post<ApiEnvelope<ShippingCase>>(
    `/admin/shipping-cases/${id}/resolve`,
    payload,
  )
  return unwrap(res.data)
}

export async function getAramexCredentials(): Promise<AramexCredentialsStatus> {
  const res = await api.get<ApiEnvelope<AramexCredentialsStatus>>(
    '/admin/shipping/aramex-credentials',
  )
  return unwrap(res.data)
}

export async function saveAramexCredentials(
  payload: SaveAramexCredentialsPayload,
): Promise<AramexCredentialsStatus> {
  const res = await api.put<ApiEnvelope<AramexCredentialsStatus>>(
    '/admin/shipping/aramex-credentials',
    payload,
  )
  return unwrap(res.data)
}
