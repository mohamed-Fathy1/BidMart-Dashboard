import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { SHIPMENT_STATUSES } from '@/types/api'
import { useUrlListState } from '@/lib/use-url-list-state'
import { useListPageData } from '@/lib/use-list-page-data'
import { format } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ShipmentsSearch } from '@/routes/_authed.shipping.shipments'
import { PageHeader } from '@/components/shared/page-header'
import { SearchInput } from '@/components/shared/search-input'
import { FilterSelect } from '@/components/shared/filter-select'
import { DateRangeField } from '@/components/shared/date-range-field'
import { TableFiltersShell } from '@/components/shared/table-filters-shell'
import { DataTable } from '@/components/data-table/data-table'
import { Input } from '@/components/ui/input'
import { useShipmentColumns } from '@/features/shipping/shipments.columns'
import { useShipmentsQuery } from '@/features/shipping/shipping.queries'

const shipmentsRoute = getRouteApi('/_authed/shipping/shipments')

export function ShipmentsListPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { search, searchValue, pagination, setPagination, setSearch, setFilter, setFilters } =
    useUrlListState<ShipmentsSearch>({ route: shipmentsRoute })

  // Commit the country only once it is a full ISO-2 code (or cleared).
  const [countryDraft, setCountryDraft] = useState(search.country ?? '')
  const [syncedCountry, setSyncedCountry] = useState(search.country)
  // Follow the URL (back/forward, clear filters) unless the draft already means the same filter.
  if (search.country !== syncedCountry) {
    setSyncedCountry(search.country)
    const draftFilter = countryDraft.length === 2 ? countryDraft : undefined
    if (draftFilter !== search.country) setCountryDraft(search.country ?? '')
  }
  const rangeInvalid = !!search.from && !!search.to && search.from > search.to

  const { data: response, isLoading, isError, refetch } = useShipmentsQuery({
    search: searchValue.trim() || undefined,
    status: search.status,
    from: rangeInvalid ? undefined : search.from,
    to: rangeInvalid ? undefined : search.to,
    countryIso2: search.country,
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
  })

  const hasActiveFilters =
    searchValue.trim() !== '' || !!search.status || !!search.from || !!search.to || !!search.country

  const { rows, meta, tableProps } = useListPageData({
    response,
    isLoading,
    pagination,
    setPagination,
    hasActiveFilters,
    clearFilters: () => {
      setCountryDraft('')
      setFilters({ q: undefined, status: undefined, from: undefined, to: undefined, country: undefined })
    },
    loadError: isError
      ? { message: t('shipping:errors.list_failed'), onRetry: () => void refetch() }
      : undefined,
  })

  const columns = useShipmentColumns()

  const statusOptions = SHIPMENT_STATUSES.map((s) => ({
    value: s,
    label: t(`shipping:status.${s}`),
  }))

  const toolbar = (
    <TableFiltersShell
      meta={
        meta != null
          ? t('shipping:meta.total_shipments', { count: meta.total, total: format.number(meta.total) })
          : undefined
      }
    >
      <SearchInput
        value={searchValue}
        onChange={(v) => setSearch(v.slice(0, 50))}
        placeholder={t('shipping:filters.search_placeholder')}
        className="w-full min-w-[min(100%,220px)] sm:w-72"
      />
      <FilterSelect
        value={search.status ?? ''}
        onChange={(v) => setFilter('status', (v || undefined) as ShipmentsSearch['status'])}
        options={statusOptions}
        placeholder={t('shipping:filters.status')}
        className="min-w-[170px]"
      />
      <DateRangeField
        from={search.from ?? ''}
        to={search.to ?? ''}
        onFromChange={(v) => setFilter('from', v || undefined)}
        onToChange={(v) => setFilter('to', v || undefined)}
        fromLabel={t('shipping:filters.from')}
        toLabel={t('shipping:filters.to')}
        invalid={rangeInvalid}
        describedBy={rangeInvalid ? 'shipments-range-error' : undefined}
      />
      <Input
        value={countryDraft}
        onChange={(e) => {
          const next = e.target.value.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()
          setCountryDraft(next)
          setFilter('country', next.length === 2 ? next : undefined)
        }}
        aria-label={t('shipping:filters.country')}
        placeholder={t('shipping:filters.country_placeholder')}
        className={cn('h-8 w-36 text-sm', countryDraft && 'font-mono uppercase')}
        dir={countryDraft ? 'ltr' : undefined}
      />
      {rangeInvalid && (
        <p id="shipments-range-error" className="w-full text-xs text-destructive">
          {t('shipping:filters.range_invalid')}
        </p>
      )}
    </TableFiltersShell>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('shipping:shipments.page_title')}
        description={t('shipping:shipments.page_description')}
      />
      <DataTable
        columns={columns}
        data={rows}
        {...tableProps}
        emptyKeyPrefix="shipping:shipments.empty"
        toolbar={toolbar}
        rowLabel={(row) => row.trackingNumber ?? row.orders[0]?.ref ?? row.id}
        getRowId={(row) => row.id}
        onRowClick={(row) =>
          navigate({ to: '/shipping/shipments/$shipmentId', params: { shipmentId: row.id } })
        }
      />
    </div>
  )
}
