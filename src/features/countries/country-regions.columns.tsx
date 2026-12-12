import { type ColumnDef } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'
import type { CountryRegion } from '@/types/api'
import { StatusBadge } from '@/components/shared/status-badge'
import { format } from '@/lib/format'

export function useCountryRegionColumns(): ColumnDef<CountryRegion>[] {
  const { t } = useTranslation()

  return [
    {
      id: 'name_en',
      accessorKey: 'name_en',
      header: t('countries:regions.columns.name_en'),
      cell: ({ row }) => (
        <span className="font-medium text-foreground">{row.original.name_en}</span>
      ),
      size: 240,
      enableSorting: false,
    },
    {
      id: 'name_ar',
      accessorKey: 'name_ar',
      header: t('countries:regions.columns.name_ar'),
      cell: ({ row }) => (
        <span className="text-foreground" dir="rtl">
          {row.original.name_ar}
        </span>
      ),
      size: 240,
      enableSorting: false,
    },
    {
      accessorKey: 'is_active',
      header: t('countries:regions.columns.status'),
      cell: ({ getValue }) => (
        <StatusBadge type="boolean" status={getValue<boolean>() ? 'true' : 'false'} />
      ),
      size: 120,
      enableSorting: false,
    },
    {
      accessorKey: 'sort_order',
      header: t('countries:regions.columns.sort_order'),
      cell: ({ getValue }) => (
        <span className="font-mono text-sm tabular-nums text-muted-foreground">
          {format.number(getValue<number>())}
        </span>
      ),
      size: 100,
      enableSorting: false,
    },
  ]
}
