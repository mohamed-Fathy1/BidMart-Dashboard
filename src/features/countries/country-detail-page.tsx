import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Globe, TriangleAlert } from 'lucide-react'
import type { Country, CountryRegion } from '@/types/api'
import { format } from '@/lib/format'
import { localizedName } from '@/lib/localized-name'
import { PageHeader } from '@/components/shared/page-header'
import { DetailPageSkeleton } from '@/components/shared/detail-page-skeleton'
import { EmptyState } from '@/components/shared/empty-state'
import { ImagePreview } from '@/components/shared/image-preview'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCountryQuery, useRegionsQuery } from '@/features/countries/countries.queries'
import { CountryRegionsPanel } from '@/features/countries/country-regions-panel'

interface CountryDetailPageProps {
  countryId: string
}

export function CountryDetailPage({ countryId }: CountryDetailPageProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { data: country, isLoading, isError, refetch } = useCountryQuery(countryId)
  const cities = useRegionsQuery(countryId, 'cities')
  const states = useRegionsQuery(countryId, 'states')

  const goBack = () => navigate({ to: '/countries' })

  if (isLoading && !country) {
    return <DetailPageSkeleton hero={false} cards={1} />
  }

  if (!country) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('countries:detail.not_found_title')} onBack={goBack} />
        <Card>
          <CardContent>
            <EmptyState
              icon={Globe}
              title={
                isError ? t('countries:detail.load_failed') : t('countries:detail.not_found_title')
              }
              message={isError ? undefined : t('countries:detail.not_found_hint')}
              actionLabel={isError ? t('countries:detail.retry') : undefined}
              onAction={isError ? () => void refetch() : undefined}
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  const warnings = shippingWarnings(country, cities.data, states.data)

  return (
    <div className="space-y-6">
      <PageHeader
        title={localizedName(country, i18n)}
        onBack={goBack}
        description={<CountrySummary country={country} />}
      />

      {warnings.length > 0 && (
        <div
          role="status"
          className="space-y-1.5 rounded-lg border border-amber-200/70 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {warnings.map((key) => (
            <p key={key} className="flex items-start gap-2.5 leading-relaxed">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t(key)}
            </p>
          ))}
        </div>
      )}

      <Tabs defaultValue="cities" className="gap-6">
        <TabsList>
          <TabsTrigger value="cities">
            {t('countries:regions.cities.tab')}
            <RegionCount rows={cities.data} />
          </TabsTrigger>
          <TabsTrigger value="states">
            {t('countries:regions.states.tab')}
            <RegionCount rows={states.data} />
          </TabsTrigger>
        </TabsList>
        <TabsContent value="cities">
          <CountryRegionsPanel countryId={countryId} kind="cities" />
        </TabsContent>
        <TabsContent value="states">
          <CountryRegionsPanel countryId={countryId} kind="states" />
        </TabsContent>
      </Tabs>
    </div>
  )
}

/**
 * The API lets an operator enable shipping with no active cities, or require
 * states with none active. Either one blocks every address in the country.
 */
function shippingWarnings(
  country: Country,
  cities: CountryRegion[] | undefined,
  states: CountryRegion[] | undefined,
): string[] {
  if (!country.is_shipping_enabled) return []
  const warnings: string[] = []
  if (cities && !cities.some((c) => c.is_active)) {
    warnings.push('countries:detail.warnings.no_active_cities')
  }
  if (country.state_required && states && !states.some((s) => s.is_active)) {
    warnings.push('countries:detail.warnings.no_active_states')
  }
  return warnings
}

interface CountrySummaryProps {
  country: Country
}

function CountrySummary({ country }: CountrySummaryProps) {
  const { t } = useTranslation()
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <ImagePreview src={country.image_url} alt={country.name_en} size="sm" />
      <span className="font-mono text-xs tabular-nums tracking-wide">
        {country.iso_code}
        {' / '}
        {country.iso2_code ?? t('countries:detail.no_iso2')}
      </span>
      <span className="font-medium text-foreground">
        {country.is_shipping_enabled
          ? t('countries:detail.shipping_on')
          : t('countries:detail.shipping_off')}
      </span>
      <span>
        {country.postal_code_required
          ? t('countries:detail.postal_code_required')
          : t('countries:detail.postal_code_optional')}
      </span>
      <span>
        {country.state_required
          ? t('countries:detail.state_required')
          : t('countries:detail.state_optional')}
      </span>
    </span>
  )
}

interface RegionCountProps {
  rows: CountryRegion[] | undefined
}

function RegionCount({ rows }: RegionCountProps) {
  if (!rows) return null
  return (
    <span className="font-mono text-xs tabular-nums text-muted-foreground">
      {format.number(rows.length)}
    </span>
  )
}
