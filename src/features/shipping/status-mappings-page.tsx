import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ColumnDef } from '@tanstack/react-table'
import { Info, Pencil, Plus } from 'lucide-react'
import type { ShipmentStatusMapping } from '@/types/api'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { Can } from '@/components/permissions/can'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { DataTable, type RowActionItem } from '@/components/data-table/data-table'
import { Button } from '@/components/ui/button'
import { useStatusMappingsQuery } from '@/features/shipping/shipping.queries'
import { StatusMappingDialog } from '@/features/shipping/status-mapping-dialog'

export function StatusMappingsPage() {
  const { t } = useTranslation()
  const canManage = usePermission(PERMISSIONS.shipments.manage)
  const { data, isLoading, isError, refetch } = useStatusMappingsQuery()
  const [dialog, setDialog] = useState<{ open: boolean; mapping: ShipmentStatusMapping | null }>({
    open: false,
    mapping: null,
  })

  const rows = [...(data ?? [])].sort((a, b) => a.updateCode.localeCompare(b.updateCode))

  const columns: ColumnDef<ShipmentStatusMapping>[] = [
    {
      accessorKey: 'updateCode',
      header: t('shipping:mappings.code'),
      cell: ({ row }) => (
        <span className="font-mono text-sm tabular-nums text-foreground" dir="ltr">
          {row.original.updateCode}
        </span>
      ),
      size: 140,
    },
    {
      accessorKey: 'status',
      header: t('shipping:mappings.status'),
      cell: ({ row }) => <StatusBadge type="shipment" status={row.original.status} />,
      size: 180,
    },
    {
      accessorKey: 'description',
      header: t('shipping:mappings.description'),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground" dir="auto">
          {row.original.description}
        </span>
      ),
    },
  ]

  function rowActions(row: ShipmentStatusMapping): RowActionItem<ShipmentStatusMapping>[] {
    return [
      {
        label: t('shipping:mappings.edit'),
        icon: Pencil,
        onClick: () => setDialog({ open: true, mapping: row }),
      },
    ]
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('shipping:mappings.page_title')}
        description={t('shipping:mappings.page_description')}
        actions={
          <Can permission={PERMISSIONS.shipments.manage}>
            <Button size="sm" onClick={() => setDialog({ open: true, mapping: null })}>
              <Plus className="size-4" />
              {t('shipping:mappings.create')}
            </Button>
          </Can>
        }
      />

      <div className="flex gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-rest">
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <ul className="space-y-1 text-xs text-muted-foreground">
          <li>{t('shipping:mappings.note_no_reprocess')}</li>
          <li>{t('shipping:mappings.note_branch')}</li>
          <li>{t('shipping:mappings.note_unverified')}</li>
        </ul>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        emptyKeyPrefix="shipping:mappings.empty"
        actions={canManage ? rowActions : undefined}
        rowLabel={(row) => row.updateCode}
        getRowId={(row) => row.updateCode}
        onRowClick={canManage ? (row) => setDialog({ open: true, mapping: row }) : undefined}
        loadError={
          isError
            ? { message: t('shipping:errors.mappings_failed'), onRetry: () => void refetch() }
            : undefined
        }
      />

      <StatusMappingDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        mapping={dialog.mapping}
      />
    </div>
  )
}
