import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable } from '@/components/data-table/data-table'
import { PageHeader } from '@/components/shared/page-header'
import { SearchInput } from '@/components/shared/search-input'
import { FilterSelect } from '@/components/shared/filter-select'
import { TableFiltersShell } from '@/components/shared/table-filters-shell'
import { ResolvedRangeLabel } from '@/components/shared/resolved-range-label'
import { ReportDateRangeFilter } from '@/components/shared/report-date-range-filter'
import { useUrlListState } from '@/lib/use-url-list-state'
import { useListPageData } from '@/lib/use-list-page-data'
import { rangeParamsFor, rangeValidationError } from '@/lib/report-range'
import { localizedName } from '@/lib/localized-name'
import { useRatingsReviewsQuery, useRatingsSellersQuery } from '@/features/reports/reports.queries'
import { useCategoriesQuery } from '@/features/categories/categories.queries'
import { useRatingsReviewsColumns } from '@/features/reports/ratings-reviews.columns'
import { useRatingsSellersColumns } from '@/features/reports/ratings-sellers.columns'
import { ReportExport } from '@/features/reports/report-export'
import { RatingsSummary } from '@/features/reports/ratings-summary'
import type { RatingsReviewsFilters, RatingsSellersFilters } from '@/features/reports/reports.api'
import {
  RATINGS_TABS,
  REPORT_DEFAULT_LIMIT,
  REPORT_PAGE_SIZES,
} from '@/features/reports/report-options'
import { readEnum } from '@/lib/list-search'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import type { RatingsReportSearch } from '@/routes/_authed.reports.ratings'

const ratingsRoute = getRouteApi('/_authed/reports/ratings')

export function RatingsReportPage() {
  const { t, i18n } = useTranslation()
  const navigate = ratingsRoute.useNavigate()
  const canOpenSeller = usePermission(PERMISSIONS.users.view)

  const { search, pagination, setPagination, setFilter, setFilters } =
    useUrlListState<RatingsReportSearch>({
      route: ratingsRoute,
      defaultLimit: REPORT_DEFAULT_LIMIT,
    })

  const rangeError = rangeValidationError(search.startDate, search.endDate)
  const range = rangeParamsFor(search.startDate, search.endDate)

  const paging = { page: pagination.pageIndex + 1, limit: pagination.pageSize }

  const reviewsFilters: RatingsReviewsFilters = {
    ...range,
    sellerName: search.sellerName,
    rating: search.rating,
    categoryId: search.categoryId,
  }

  const sellersFilters: RatingsSellersFilters = {
    ...range,
    sellerName: search.sellerName,
  }

  const reviewsQuery = useRatingsReviewsQuery(
    { ...reviewsFilters, ...paging },
    search.tab === 'reviews' && !rangeError,
  )
  const sellersQuery = useRatingsSellersQuery(
    { ...sellersFilters, ...paging },
    search.tab === 'sellers' && !rangeError,
  )
  const reviewsResponse = reviewsQuery.isError || rangeError ? undefined : reviewsQuery.data
  const sellersResponse = sellersQuery.isError || rangeError ? undefined : sellersQuery.data

  const { data: categoriesResponse } = useCategoriesQuery({ limit: 100 })

  const activeResponse = search.tab === 'reviews' ? reviewsResponse : sellersResponse
  const activeMeta = activeResponse?.meta

  const {
    rows: reviewRows,
    tableProps: reviewsTableProps,
  } = useListPageData({
    response: reviewsResponse,
    isLoading: reviewsQuery.isLoading,
    pagination,
    setPagination,
    hasActiveFilters: !!(search.sellerName || search.rating || search.categoryId || search.startDate || search.endDate),
    clearFilters: () =>
      setFilters({
        sellerName: undefined,
        rating: undefined,
        categoryId: undefined,
        startDate: undefined,
        endDate: undefined,
      }),
    loadError: reviewsQuery.isError
      ? { message: t('reports:common.load_failed'), onRetry: () => void reviewsQuery.refetch() }
      : undefined,
  })

  const {
    rows: sellerRows,
    tableProps: sellersTableProps,
  } = useListPageData({
    response: sellersResponse,
    isLoading: sellersQuery.isLoading,
    pagination,
    setPagination,
    hasActiveFilters: !!(search.sellerName || search.startDate || search.endDate),
    clearFilters: () =>
      setFilters({ sellerName: undefined, startDate: undefined, endDate: undefined }),
    loadError: sellersQuery.isError
      ? { message: t('reports:common.load_failed'), onRetry: () => void sellersQuery.refetch() }
      : undefined,
  })

  const reviewsColumns = useRatingsReviewsColumns()
  const sellersColumns = useRatingsSellersColumns()

  const ratingOptions = [1, 2, 3, 4, 5].map((value) => ({
    value: String(value),
    label: t('reports:ratings.filters.stars', { count: value }),
  }))

  const categoryOptions =
    categoriesResponse?.data.map((category) => ({
      value: category.id,
      label: localizedName(category, i18n),
    })) ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('reports:ratings.title')}
        description={
          <ResolvedRangeLabel
            range={activeMeta?.dateRange}
            fallback={t('reports:ratings.description')}
          />
        }
        actions={
          search.tab === 'reviews' ? (
            <ReportExport
              report="ratingsReviews"
              filters={reviewsFilters}
              resolvedWindow={
                reviewsQuery.isPlaceholderData ? undefined : reviewsResponse?.meta.dateRange
              }
              disabled={!!rangeError}
            />
          ) : (
            <ReportExport
              report="ratingsSellers"
              filters={sellersFilters}
              resolvedWindow={
                sellersQuery.isPlaceholderData ? undefined : sellersResponse?.meta.dateRange
              }
              disabled={!!rangeError}
            />
          )
        }
      />

      <Tabs
        value={search.tab}
        onValueChange={(tab) =>
          setFilters({
            tab: readEnum(tab, RATINGS_TABS),
            rating: undefined,
            categoryId: undefined,
          })
        }
        className="gap-6"
      >
        <TabsList variant="line">
          <TabsTrigger value="reviews">{t('reports:ratings.tabs.reviews')}</TabsTrigger>
          <TabsTrigger value="sellers">{t('reports:ratings.tabs.sellers')}</TabsTrigger>
        </TabsList>

        <TableFiltersShell
          meta={
            activeMeta
              ? t(`reports:ratings.meta_${search.tab}`, { count: activeMeta.total })
              : undefined
          }
        >
          <SearchInput
            value={search.sellerName ?? ''}
            onChange={(v) => setFilter('sellerName', v || undefined)}
            placeholder={t('reports:ratings.filters.seller')}
            className="w-full min-w-[min(100%,220px)] sm:w-80"
          />
          {search.tab === 'reviews' && (
            <>
              <FilterSelect
                value={search.rating ? String(search.rating) : ''}
                onChange={(v) => setFilter('rating', v ? Number(v) : undefined)}
                options={ratingOptions}
                placeholder={t('reports:ratings.filters.rating')}
                className="min-w-[140px]"
              />
              <FilterSelect
                value={search.categoryId ?? ''}
                onChange={(v) => setFilter('categoryId', v || undefined)}
                options={categoryOptions}
                placeholder={t('reports:ratings.filters.category')}
                className="min-w-[160px]"
              />
            </>
          )}
          <ReportDateRangeFilter
            from={search.startDate}
            to={search.endDate}
            onChange={(next) => setFilters({ startDate: next.from, endDate: next.to })}
          />
        </TableFiltersShell>

        {!rangeError && (
          <>
            <TabsContent value="reviews" className="space-y-6">
              {reviewsResponse?.meta.summary && <RatingsSummary summary={reviewsResponse.meta.summary} />}

              <DataTable
                columns={reviewsColumns}
                data={reviewRows}
                {...reviewsTableProps}
                pageSizeOptions={REPORT_PAGE_SIZES}
                getRowId={(row) => row.ratingId}
                emptyKeyPrefix="reports:ratings.empty_reviews"
              />
            </TabsContent>

            <TabsContent value="sellers">
              <DataTable
                columns={sellersColumns}
                data={sellerRows}
                {...sellersTableProps}
                pageSizeOptions={REPORT_PAGE_SIZES}
                getRowId={(row) => row.sellerId}
                rowLabel={(row) => row.sellerName}
                onRowClick={
                  canOpenSeller
                    ? (row) => navigate({ to: '/users/$userId', params: { userId: row.sellerId } })
                    : undefined
                }
                emptyKeyPrefix="reports:ratings.empty_sellers"
              />
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  )
}
