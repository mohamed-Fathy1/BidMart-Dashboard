import { type ColumnDef } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'
import type { ShippingCase } from '@/types/api'
import { StatusBadge } from '@/components/shared/status-badge'
import { format } from '@/lib/format'

export function useShippingCaseColumns(): ColumnDef<ShippingCase>[] {
  const { t } = useTranslation()

  return [
    {
      accessorKey: 'orderRef',
      header: t('shipping:cases.columns.order'),
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-mono text-sm tabular-nums text-foreground" dir="ltr">
            {row.original.orderRef}
          </span>
          {row.original.trackingNumber && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground" dir="ltr">
              {row.original.trackingNumber}
            </span>
          )}
        </div>
      ),
      size: 170,
    },
    {
      accessorKey: 'kind',
      header: t('shipping:cases.columns.kind'),
      cell: ({ row }) => (
        <span className="text-sm text-foreground">{t(`shipping:case_kind.${row.original.kind}`)}</span>
      ),
      size: 130,
    },
    {
      accessorKey: 'status',
      header: t('shipping:cases.columns.status'),
      cell: ({ row }) => <StatusBadge type="shippingCase" status={row.original.status} />,
      size: 120,
    },
    {
      accessorKey: 'orderTotal',
      header: t('shipping:cases.columns.order_total'),
      cell: ({ row }) => (
        <span className="font-mono text-sm tabular-nums text-foreground">
          {format.currency(row.original.orderTotal, { currency: row.original.currencyCode })}
        </span>
      ),
      size: 140,
    },
    {
      id: 'refunds',
      header: t('shipping:cases.columns.refunds'),
      cell: ({ row }) => {
        const r = row.original
        if (r.status !== 'RESOLVED') return <span className="text-muted-foreground">—</span>
        const total = (r.refundToBuyer ?? 0) + (r.refundToSeller ?? 0)
        return (
          <span className="font-mono text-sm tabular-nums text-foreground">
            {format.currency(total, { currency: r.currencyCode })}
          </span>
        )
      },
      size: 140,
    },
    {
      accessorKey: 'createdAt',
      header: t('shipping:cases.columns.created_at'),
      cell: ({ row }) => (
        <span className="font-mono text-sm tabular-nums text-muted-foreground">
          {format.dateTime(row.original.createdAt)}
        </span>
      ),
      size: 170,
    },
  ]
}
