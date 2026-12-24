import { api, fileApi } from '@/lib/axios'
import { reportExportFilename } from '@/lib/download'
import {
  unwrap,
  unwrapPaginatedWithMeta,
  type ApiEnvelope,
  type FinancialReportMeta,
  type FinancialReportRow,
  type FinancialReportStatus,
  type LivestreamReportRow,
  type LivestreamSortBy,
  type LivestreamsReportMeta,
  type OrderDrilldown,
  type OrderReportGroup,
  type OrderReportRow,
  type OrdersReportMeta,
  type PaginatedWithMeta,
  type RatingsReportMeta,
  type RatingsReviewRow,
  type RatingsSellerRow,
  type ReportDateRange,
  type ReportMeta,
  type RefundEnforceResult,
} from '@/types/api'

/*
 * Contract B: `startDate` + `endDate` travel together (both or neither), and
 * every endpoint rejects unknown query fields with a 400. Each endpoint gets
 * its own params interface so a filter from one screen cannot leak into another.
 */

export interface ReportRangeParams {
  startDate?: string
  endDate?: string
}

export interface ReportPagingParams {
  page?: number
  limit?: number
}

export interface FinancialReportFilters extends ReportRangeParams {
  storeName?: string
  customerName?: string
  status?: FinancialReportStatus
}

export interface ListFinancialReportParams extends FinancialReportFilters, ReportPagingParams {}

export interface RatingsReviewsFilters extends ReportRangeParams {
  sellerName?: string
  /** Exact star level, 1 to 5. */
  rating?: number
  categoryId?: string
}

export interface RatingsReviewsParams extends RatingsReviewsFilters, ReportPagingParams {}

export interface RatingsSellersFilters extends ReportRangeParams {
  sellerName?: string
}

export interface RatingsSellersParams extends RatingsSellersFilters, ReportPagingParams {}

export interface OrdersReportFilters extends ReportRangeParams {
  /** Filters the list only; `meta.summary` always describes the whole window. */
  group?: OrderReportGroup
}

export interface OrdersReportParams extends OrdersReportFilters, ReportPagingParams {}

export interface LivestreamsReportFilters extends ReportRangeParams {
  sortBy?: LivestreamSortBy
}

export interface LivestreamsReportParams extends LivestreamsReportFilters, ReportPagingParams {}

export async function listFinancialReport(
  params: ListFinancialReportParams,
): Promise<PaginatedWithMeta<FinancialReportRow, FinancialReportMeta>> {
  const res = await api.get<ApiEnvelope<FinancialReportRow[]> & { meta?: FinancialReportMeta }>(
    '/admin/reports/financial',
    { params },
  )
  return unwrapPaginatedWithMeta(res.data)
}

export type ReportExportFormat = 'xlsx' | 'pdf'

export interface ReportExportFilters {
  financial: FinancialReportFilters
  ratingsReviews: RatingsReviewsFilters
  ratingsSellers: RatingsSellersFilters
  orders: OrdersReportFilters
  livestreams: LivestreamsReportFilters
}

export type ReportExportKind = keyof ReportExportFilters

const REPORT_EXPORTS: Record<ReportExportKind, { path: string; filePrefix: string }> = {
  financial: { path: 'financial', filePrefix: 'financial-report' },
  ratingsReviews: { path: 'ratings', filePrefix: 'ratings-report' },
  ratingsSellers: { path: 'ratings/sellers', filePrefix: 'seller-ratings-report' },
  orders: { path: 'orders', filePrefix: 'orders-report' },
  livestreams: { path: 'livestreams', filePrefix: 'livestreams-report' },
}

export interface ExportedFile {
  blob: Blob
  filename: string
}

/**
 * An export takes the table's filters (never `page` / `limit`, which answer
 * 400) and returns the file body. Errors arrive as a Blob and are decoded by
 * `fileApi`, so `REPORT_EXPORT_TOO_LARGE` surfaces as `error.code`.
 * `resolvedWindow` is the window the page shows; it names the file.
 */
export async function exportReport<K extends ReportExportKind>(
  report: K,
  filters: ReportExportFilters[K],
  format: ReportExportFormat,
  resolvedWindow: ReportDateRange | undefined,
): Promise<ExportedFile> {
  const { path, filePrefix } = REPORT_EXPORTS[report]
  const res = await fileApi.get<Blob>(`/admin/reports/${path}/export`, {
    params: { ...filters, format },
    responseType: 'blob',
  })
  return { blob: res.data, filename: reportExportFilename(filePrefix, format, resolvedWindow) }
}

/** Live on every call; shared by the Financial and Orders & Sales reports. */
export async function getOrderDrilldown(orderId: string): Promise<OrderDrilldown> {
  const res = await api.get<ApiEnvelope<OrderDrilldown> | OrderDrilldown>(
    `/admin/reports/financial/orders/${orderId}`,
  )
  return unwrap(res.data)
}

/** Refunds the buyer in full and recovers it from the seller. Cannot be undone. */
export async function enforceRejectedRefund(args: {
  orderId: string
  note: string
}): Promise<RefundEnforceResult> {
  const res = await api.post<ApiEnvelope<RefundEnforceResult> | RefundEnforceResult>(
    `/admin/orders/${args.orderId}/refund/enforce`,
    { note: args.note },
  )
  return unwrap(res.data)
}

export async function listRatingsReviews(
  params: RatingsReviewsParams,
): Promise<PaginatedWithMeta<RatingsReviewRow, RatingsReportMeta>> {
  const res = await api.get<ApiEnvelope<RatingsReviewRow[]> & { meta?: RatingsReportMeta }>(
    '/admin/reports/ratings',
    { params },
  )
  return unwrapPaginatedWithMeta(res.data)
}

export async function listRatingsSellers(
  params: RatingsSellersParams,
): Promise<PaginatedWithMeta<RatingsSellerRow, ReportMeta>> {
  const res = await api.get<ApiEnvelope<RatingsSellerRow[]> & { meta?: ReportMeta }>(
    '/admin/reports/ratings/sellers',
    { params },
  )
  return unwrapPaginatedWithMeta(res.data)
}

export async function listOrdersReport(
  params: OrdersReportParams,
): Promise<PaginatedWithMeta<OrderReportRow, OrdersReportMeta>> {
  const res = await api.get<ApiEnvelope<OrderReportRow[]> & { meta?: OrdersReportMeta }>(
    '/admin/reports/orders',
    { params },
  )
  return unwrapPaginatedWithMeta(res.data)
}

export async function listLivestreamsReport(
  params: LivestreamsReportParams,
): Promise<PaginatedWithMeta<LivestreamReportRow, LivestreamsReportMeta>> {
  const res = await api.get<
    ApiEnvelope<LivestreamReportRow[]> & { meta?: LivestreamsReportMeta }
  >('/admin/reports/livestreams', { params })
  return unwrapPaginatedWithMeta(res.data)
}
