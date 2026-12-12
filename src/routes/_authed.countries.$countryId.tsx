import { createFileRoute } from '@tanstack/react-router'
import { CountryDetailPage } from '@/features/countries/country-detail-page'

export const Route = createFileRoute('/_authed/countries/$countryId')({
  component: CountryDetailRoute,
})

function CountryDetailRoute() {
  const { countryId } = Route.useParams()
  return <CountryDetailPage key={countryId} countryId={countryId} />
}
