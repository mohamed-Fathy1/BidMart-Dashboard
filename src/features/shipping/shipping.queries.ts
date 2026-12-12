import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { extractApiErrorCode } from '@/lib/axios'
import { createResourceKeys } from '@/lib/query-keys'
import {
  useResourceMutation,
  type ResourceMutationOptions,
} from '@/lib/use-resource-mutation'
import {
  chargeWeightDiscrepancy,
  getAramexCredentials,
  getShipment,
  getShipmentLabel,
  listShipments,
  listShippingCases,
  listStatusMappings,
  refreshShipmentTracking,
  resolveShippingCase,
  retryShipment,
  saveAramexCredentials,
  saveStatusMapping,
  simulateShipmentTracking,
  type ListShipmentsParams,
  type ListShippingCasesParams,
  type ResolveShippingCasePayload,
  type SaveAramexCredentialsPayload,
  type StatusMappingPayload,
  type WeightDiscrepancyPayload,
} from '@/features/shipping/shipping.api'
import type { ShipmentDetail } from '@/types/api'

export const shipmentKeys = createResourceKeys<ListShipmentsParams>('shipments')
const shippingCaseKeys = createResourceKeys<ListShippingCasesParams>('shipping-cases')
const statusMappingsKey = ['shipping', 'status-mappings'] as const
const aramexCredentialsKey = ['shipping', 'aramex-credentials'] as const

/** `/admin/*` answers in English, so known codes are translated here. */
const SHIPPING_ERROR_KEYS: Record<string, string> = {
  SHIPMENT_NOT_FOUND: 'shipping:errors.shipment_not_found',
  SHIPMENT_NOT_OPEN: 'shipping:errors.shipment_not_open',
  SHIPMENT_NOT_READY: 'shipping:errors.shipment_not_ready',
  CUSTOMS_DESCRIPTION_REQUIRED: 'shipping:errors.customs_description_required',
  SHIPMENT_CREATION_FAILED: 'shipping:errors.shipment_creation_failed',
  SHIPPING_RATE_UNAVAILABLE: 'shipping:errors.rate_unavailable',
  SHIPMENT_LABEL_UNAVAILABLE: 'shipping:errors.label_unavailable',
  SHIPPING_SIMULATOR_DISABLED: 'shipping:errors.simulator_disabled',
  SHIPPING_CASE_NOT_FOUND: 'shipping:errors.case_not_found',
  SHIPPING_CASE_ALREADY_RESOLVED: 'shipping:errors.case_already_resolved',
  ORDER_NOT_FOUND: 'shipping:errors.order_not_found',
  WALLET_NOT_FOUND: 'shipping:errors.wallet_not_found',
  VALIDATION_FAILED: 'shipping:errors.validation_failed',
}

/** Aramex refused or failed: the detail now carries `lastError`, so reload it. */
const DETAIL_STALE_CODES = ['SHIPMENT_CREATION_FAILED', 'SHIPPING_RATE_UNAVAILABLE']

/**
 * `useResourceMutation` with the shipping error map. `SHIPPING_NOT_CONFIGURED`
 * gets its own toast with a jump to the Aramex account page, and a 502 from
 * Aramex reloads the shipment so its `lastError` shows.
 */
function useShippingMutation<TArgs, TData>(
  opts: ResourceMutationOptions<TArgs, TData> & {
    shipmentId?: (args: TArgs) => string
    /** Replaces the default "open the Aramex account page" toast for this endpoint. */
    notConfiguredKey?: string
  },
) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { shipmentId, notConfiguredKey, ...rest } = opts
  return useResourceMutation<TArgs, TData>({
    ...rest,
    errorKeyByCode: { ...SHIPPING_ERROR_KEYS, ...rest.errorKeyByCode },
    silentCodes: ['SHIPPING_NOT_CONFIGURED', ...(rest.silentCodes ?? [])],
    onError: (error, args) => {
      const code = extractApiErrorCode(error)
      if (code === 'SHIPPING_NOT_CONFIGURED' && notConfiguredKey) {
        toast.error(t(notConfiguredKey), { id: 'shipping-not-configured' })
      } else if (code === 'SHIPPING_NOT_CONFIGURED') {
        toast.error(t('shipping:errors.not_configured'), {
          id: 'shipping-not-configured',
          duration: 8000,
          action: {
            label: t('shipping:errors.open_aramex_account'),
            onClick: () => void navigate({ to: '/shipping/aramex' }),
          },
        })
      }
      if (code && DETAIL_STALE_CODES.includes(code) && shipmentId) {
        void queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId(args)) })
      }
      rest.onError?.(error, args)
    },
  })
}

export function useShipmentsQuery(params: ListShipmentsParams) {
  return useQuery({
    queryKey: shipmentKeys.list(params),
    queryFn: () => listShipments(params),
    placeholderData: keepPreviousData,
  })
}

export function useShipmentDetailQuery(id: string) {
  return useQuery({
    queryKey: shipmentKeys.detail(id),
    queryFn: () => getShipment(id),
  })
}

export function useStatusMappingsQuery() {
  return useQuery({
    queryKey: statusMappingsKey,
    queryFn: listStatusMappings,
  })
}

export function useShippingCasesQuery(params: ListShippingCasesParams, enabled = true) {
  return useQuery({
    queryKey: shippingCaseKeys.list(params),
    enabled,
    queryFn: () => listShippingCases(params),
    placeholderData: keepPreviousData,
  })
}

export function useAramexCredentialsQuery() {
  return useQuery({
    queryKey: aramexCredentialsKey,
    queryFn: getAramexCredentials,
    // A 500 here means the stored values cannot be decrypted; retrying will not fix it.
    retry: false,
  })
}

export function useShipmentLabelMutation() {
  return useShippingMutation({
    mutationFn: (id: string) => getShipmentLabel(id),
    errorKey: 'shipping:errors.label_failed',
  })
}

function usePutDetail() {
  const queryClient = useQueryClient()
  return (detail: ShipmentDetail) => {
    queryClient.setQueryData(shipmentKeys.detail(detail.id), detail)
    void queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
  }
}

export function useRetryShipmentMutation() {
  const putDetail = usePutDetail()
  const queryClient = useQueryClient()
  return useShippingMutation({
    mutationFn: (id: string) => retryShipment(id),
    shipmentId: (id) => id,
    successKey: 'shipping:actions.retry_success',
    errorKey: 'shipping:errors.retry_failed',
    onSuccess: putDetail,
    onError: (_error, id) => {
      // A timed-out retry may still have created the shipment at Aramex.
      void queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(id) })
    },
  })
}

/**
 * The endpoint answers 200 even when the Aramex call fails, so "success" only
 * means something when the events or the status actually changed.
 */
export function useRefreshTrackingMutation() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const putDetail = usePutDetail()
  return useShippingMutation({
    mutationFn: (id: string) => refreshShipmentTracking(id),
    shipmentId: (id) => id,
    errorKey: 'shipping:errors.refresh_failed',
    onSuccess: (detail) => {
      const before = queryClient.getQueryData<ShipmentDetail>(shipmentKeys.detail(detail.id))
      const changed =
        !before ||
        before.status !== detail.status ||
        before.events.length !== detail.events.length
      putDetail(detail)
      if (changed) {
        toast.success(t('shipping:actions.refresh_updated'), { id: 'shipping-refresh' })
      } else {
        toast.info(t('shipping:actions.refresh_no_updates'), { id: 'shipping-refresh' })
      }
    },
  })
}

export function useSimulateTrackingMutation(onSimulatorDisabled: () => void) {
  const putDetail = usePutDetail()
  return useShippingMutation({
    mutationFn: ({ id, updateCode }: { id: string; updateCode: string }) =>
      simulateShipmentTracking(id, updateCode),
    shipmentId: ({ id }) => id,
    successKey: 'shipping:actions.simulate_success',
    errorKey: 'shipping:errors.simulate_failed',
    onSuccess: putDetail,
    onError: (error) => {
      if (extractApiErrorCode(error) === 'SHIPPING_SIMULATOR_DISABLED') onSimulatorDisabled()
    },
  })
}

export function useWeightDiscrepancyMutation() {
  return useShippingMutation({
    mutationFn: ({ id, payload }: { id: string; payload: WeightDiscrepancyPayload }) =>
      chargeWeightDiscrepancy(id, payload),
    errorKey: 'shipping:errors.weight_failed',
  })
}

export function useSaveStatusMappingMutation() {
  return useShippingMutation({
    mutationFn: ({ code, payload }: { code: string; payload: StatusMappingPayload }) =>
      saveStatusMapping(code, payload),
    invalidate: [statusMappingsKey],
    successKey: 'shipping:mappings.save_success',
    errorKey: 'shipping:errors.mapping_failed',
  })
}

export function useResolveShippingCaseMutation() {
  const queryClient = useQueryClient()
  return useShippingMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ResolveShippingCasePayload }) =>
      resolveShippingCase(id, payload),
    invalidate: [shippingCaseKeys.lists()],
    successKey: 'shipping:cases.resolve_success',
    errorKey: 'shipping:errors.resolve_failed',
    onError: (error) => {
      if (extractApiErrorCode(error) === 'SHIPPING_CASE_ALREADY_RESOLVED') {
        void queryClient.invalidateQueries({ queryKey: shippingCaseKeys.lists() })
      }
    },
  })
}

export function useSaveAramexCredentialsMutation() {
  const queryClient = useQueryClient()
  return useShippingMutation({
    mutationFn: (payload: SaveAramexCredentialsPayload) => saveAramexCredentials(payload),
    successKey: 'shipping:aramex.save_success',
    errorKey: 'shipping:errors.aramex_save_failed',
    notConfiguredKey: 'shipping:errors.aramex_server_key_missing',
    onSuccess: (status) => queryClient.setQueryData(aramexCredentialsKey, status),
  })
}
