import { useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { ShippingCase } from '@/types/api'
import { useUrlListState } from '@/lib/use-url-list-state'
import { useListPageData } from '@/lib/use-list-page-data'
import { format } from '@/lib/format'
import type { ShippingCasesSearch } from '@/routes/_authed.shipping.cases'
import { PageHeader } from '@/components/shared/page-header'
import { FilterSelect } from '@/components/shared/filter-select'
import { TableFiltersShell } from '@/components/shared/table-filters-shell'
import { DataTable } from '@/components/data-table/data-table'
import { useShippingCaseColumns } from '@/features/shipping/shipping-cases.columns'
import { useShippingCasesQuery } from '@/features/shipping/shipping.queries'
import { ShippingCaseSheet } from '@/features/shipping/shipping-case-sheet'

const casesRoute = getRouteApi('/_authed/shipping/cases')

export function ShippingCasesPage() {
  const { t } = useTranslation()
  const { search, pagination, setPagination, setFilter } =
    useUrlListState<ShippingCasesSearch>({ route: casesRoute })
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { data: response, isLoading, isError, refetch } = useShippingCasesQuery({
    status: search.status,
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
  })

  const { rows, meta, tableProps } = useListPageData({
    response,
    isLoading,
    pagination,
    setPagination,
    hasActiveFilters: !!search.status,
    clearFilters: () => setFilter('status', undefined),
    loadError: isError
      ? { message: t('shipping:errors.cases_failed'), onRetry: () => void refetch() }
      : undefined,
  })

  // Read the row from the live list so a refetch (e.g. after a 409) shows the resolved state.
  const selected: ShippingCase | null = rows.find((r) => r.id === selectedId) ?? null
  const siblingCount = selected
    ? rows.filter((r) => r.orderId === selected.orderId && r.id !== selected.id).length
    : 0

  // The API cannot filter by order; the latest resolved cases are the best record of earlier payouts.
  const { data: resolved } = useShippingCasesQuery(
    { status: 'RESOLVED', page: 1, limit: 100 },
    !!selected && selected.status === 'OPEN',
  )
  const priorPaid = selected
    ? (resolved?.data ?? [])
        .filter((r) => r.orderId === selected.orderId && r.id !== selected.id)
        .reduce((sum, r) => sum + (r.refundToBuyer ?? 0) + (r.refundToSeller ?? 0), 0)
    : 0

  const columns = useShippingCaseColumns()

  const toolbar = (
    <TableFiltersShell
      meta={
        meta != null
          ? t('shipping:cases.meta_total', { count: meta.total, total: format.number(meta.total) })
          : undefined
      }
    >
      <FilterSelect
        value={search.status ?? ''}
        onChange={(v) => setFilter('status', (v || undefined) as ShippingCasesSearch['status'])}
        options={[
          { value: 'OPEN', label: t('shipping:case_status.OPEN') },
          { value: 'RESOLVED', label: t('shipping:case_status.RESOLVED') },
        ]}
        placeholder={t('shipping:cases.filter_status')}
        className="min-w-[160px]"
      />
    </TableFiltersShell>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('shipping:cases.page_title')}
        description={t('shipping:cases.page_description')}
      />
      <DataTable
        columns={columns}
        data={rows}
        {...tableProps}
        emptyKeyPrefix="shipping:cases.empty"
        toolbar={toolbar}
        rowLabel={(row) => row.orderRef}
        getRowId={(row) => row.id}
        onRowClick={(row) => setSelectedId(row.id)}
      />
      <ShippingCaseSheet
        shippingCase={selected}
        siblingCount={siblingCount}
        priorPaid={priorPaid}
        onClose={() => setSelectedId(null)}
      />
    </div>
  )
}
