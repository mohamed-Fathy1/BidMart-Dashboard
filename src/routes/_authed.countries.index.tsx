import { createFileRoute } from '@tanstack/react-router'
import { CountriesListPage } from '@/features/countries/countries-list-page'
import { parseListSearchBase, readBoolean, type ListSearchBase } from '@/lib/list-search'

export interface CountriesSearch extends ListSearchBase {
  isEnabled?: boolean
}

export const Route = createFileRoute('/_authed/countries/')({
  validateSearch: (search: Record<string, unknown>): CountriesSearch => ({
    ...parseListSearchBase(search),
    isEnabled: readBoolean(search.isEnabled),
  }),
  component: CountriesListPage,
})
