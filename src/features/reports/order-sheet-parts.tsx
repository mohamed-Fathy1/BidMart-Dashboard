import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { IdValue } from '@/features/reports/report-cells'

interface SheetSectionProps {
  title: string
  action?: ReactNode
  children: ReactNode
}

export function SheetSection({ title, action, children }: SheetSectionProps) {
  return (
    <section className="px-6 py-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

interface CopyableIdProps {
  id: string | null
  copyLabel: string
}

export function CopyableId({ id, copyLabel }: CopyableIdProps) {
  const { t } = useTranslation()

  async function handleCopy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(t('reports:common.copied'))
    } catch {
      toast.error(t('reports:common.copy_failed'))
    }
  }

  return (
    <span className="flex items-center gap-1">
      <IdValue id={id} />
      {id && (
        <Button variant="ghost" size="icon-sm" aria-label={copyLabel} onClick={() => void handleCopy(id)}>
          <Copy className="size-4" />
        </Button>
      )}
    </span>
  )
}
