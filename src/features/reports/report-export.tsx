import { Download, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  exportReport,
  type ReportExportFilters,
  type ReportExportFormat,
  type ReportExportKind,
} from '@/features/reports/reports.api'
import type { ReportDateRange } from '@/types/api'
import { saveBlob } from '@/lib/download'
import { useResourceMutation } from '@/lib/use-resource-mutation'

interface ReportExportProps<K extends ReportExportKind> {
  report: K
  filters: ReportExportFilters[K]
  resolvedWindow: ReportDateRange | undefined
  disabled?: boolean
}

/**
 * Exports the whole filtered set, not the page, so it stays enabled on an
 * empty table. The server refuses above 10,000 rows with
 * `REPORT_EXPORT_TOO_LARGE`, which gets its own message.
 */
export function ReportExport<K extends ReportExportKind>({
  report,
  filters,
  resolvedWindow,
  disabled = false,
}: ReportExportProps<K>) {
  const { t } = useTranslation()

  const exportMutation = useResourceMutation({
    mutationFn: (format: ReportExportFormat) =>
      exportReport(report, filters, format, resolvedWindow),
    successKey: 'reports:export.started',
    errorKey: 'reports:export.failed',
    errorKeyByCode: { REPORT_EXPORT_TOO_LARGE: 'reports:errors.REPORT_EXPORT_TOO_LARGE' },
    // The axios interceptor already toasts a missing permission.
    silentCodes: ['FORBIDDEN'],
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename),
  })

  const isExporting = exportMutation.isPending

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled || isExporting}>
          {isExporting ? (
            <Loader2 className="size-4 motion-safe:animate-spin" />
          ) : (
            <Download className="size-4" />
          )}
          {isExporting ? t('reports:export.busy') : t('reports:export.button')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => exportMutation.mutate('xlsx')}>
          {t('reports:export.xlsx')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => exportMutation.mutate('pdf')}>
          <span className="flex flex-col">
            {t('reports:export.pdf')}
            <span className="text-xs text-muted-foreground">{t('reports:export.pdf_hint')}</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
