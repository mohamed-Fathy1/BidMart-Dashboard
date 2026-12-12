import { type ColumnDef } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import type { ShipmentListItem } from '@/types/api'
import { StatusBadge } from '@/components/shared/status-badge'
import { format } from '@/lib/format'

export function useShipmentColumns(): ColumnDef<ShipmentListItem>[] {
  const { t } = useTranslation()

  return [
    {
      id: 'tracking',
      header: t('shipping:columns.tracking'),
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="flex min-w-0 flex-col gap-0.5">
            {r.trackingNumber ? (
              <span className="font-mono text-sm tabular-nums text-foreground" dir="ltr">
                {r.trackingNumber}
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">
                {t('shipping:labels.no_tracking')}
              </span>
            )}
            {r.needsAttention && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                <AlertTriangle className="size-3.5" aria-hidden />
                {t('shipping:labels.needs_attention')}
              </span>
            )}
          </div>
        )
      },
      size: 180,
    },
    {
      id: 'orders',
      header: t('shipping:columns.orders'),
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          {row.original.orders.map((o) => (
            <span key={o.id} className="truncate font-mono text-xs tabular-nums text-foreground" dir="ltr">
              {o.ref}
            </span>
          ))}
        </div>
      ),
      size: 150,
    },
    {
      id: 'recipient',
      header: t('shipping:columns.recipient'),
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="min-w-0 max-w-[220px]">
            <p className="truncate text-sm text-foreground">{r.recipientName ?? '—'}</p>
            <p className="truncate text-xs text-muted-foreground">{r.destinationCity ?? '—'}</p>
          </div>
        )
      },
      size: 200,
    },
    {
      accessorKey: 'status',
      header: t('shipping:columns.status'),
      cell: ({ row }) => <StatusBadge type="shipment" status={row.original.status} />,
      size: 150,
    },
    {
      accessorKey: 'weightKg',
      header: t('shipping:columns.weight'),
      cell: ({ row }) => (
        <span className="font-mono text-sm tabular-nums text-foreground">
          {t('shipping:units.kg', { value: format.number(row.original.weightKg) })}
        </span>
      ),
      size: 100,
    },
    {
      accessorKey: 'createdAt',
      header: t('shipping:columns.created_at'),
      cell: ({ row }) => (
        <span className="font-mono text-sm tabular-nums text-muted-foreground">
          {format.dateTime(row.original.createdAt)}
        </span>
      ),
      size: 170,
    },
  ]
}
