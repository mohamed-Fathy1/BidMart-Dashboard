import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import type { ShipmentStatusMapping } from '@/types/api'
import { FormDialog } from '@/components/shared/form-dialog'
import { StatusBadge } from '@/components/shared/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  MAPPABLE_STATUSES,
  isMappableStatus,
  statusMappingSchema,
  type StatusMappingValues,
} from '@/features/shipping/shipping.schema'
import { useSaveStatusMappingMutation } from '@/features/shipping/shipping.queries'

interface StatusMappingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `null` creates a new mapping. */
  mapping: ShipmentStatusMapping | null
}

function toValues(mapping: ShipmentStatusMapping | null): StatusMappingValues {
  return {
    updateCode: mapping?.updateCode ?? '',
    // An unsafe stored status is shown read-only; the operator must pick a safe one.
    status: (mapping && isMappableStatus(mapping.status)
      ? mapping.status
      : '') as StatusMappingValues['status'],
    description: mapping?.description ?? '',
  }
}

export function StatusMappingDialog({ open, onOpenChange, mapping }: StatusMappingDialogProps) {
  const { t } = useTranslation()
  const mutation = useSaveStatusMappingMutation()
  const form = useForm<StatusMappingValues>({
    resolver: zodResolver(statusMappingSchema),
    defaultValues: toValues(mapping),
  })
  const { errors } = form.formState
  const isEdit = mapping !== null
  const unsafeCurrent = mapping && !isMappableStatus(mapping.status) ? mapping.status : null

  useEffect(() => {
    if (open) form.reset(toValues(mapping))
  }, [open, mapping, form])

  const submit = form.handleSubmit((v) => {
    const code = v.updateCode.trim().toUpperCase()
    mutation.mutate(
      { code, payload: { status: v.status, description: v.description.trim() } },
      { onSuccess: () => onOpenChange(false) },
    )
  })

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? t('shipping:mappings.edit_title') : t('shipping:mappings.create_title')}
      description={t('shipping:mappings.dialog_description')}
      onSubmit={submit}
      isEdit={isEdit}
      isLoading={mutation.isPending}
      size="sm"
      suppressInitialFocus
    >
      <div className="space-y-4">
        <div className="grid gap-2">
          <Label htmlFor="mapping-code">{t('shipping:mappings.code')}</Label>
          <Input
            id="mapping-code"
            maxLength={20}
            readOnly={isEdit}
            dir="ltr"
            className="font-mono uppercase"
            aria-invalid={!!errors.updateCode}
            {...form.register('updateCode', {
              setValueAs: (v: string) => v.trim().toUpperCase(),
            })}
          />
          {errors.updateCode?.message && (
            <p className="text-xs text-destructive">{t(errors.updateCode.message)}</p>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="mapping-status">{t('shipping:mappings.status')}</Label>
          {unsafeCurrent && (
            <p className="flex flex-wrap items-center gap-2 text-xs text-amber-700">
              {t('shipping:mappings.current_unsafe')}
              <StatusBadge type="shipment" status={unsafeCurrent} />
            </p>
          )}
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <Select value={field.value || undefined} onValueChange={field.onChange}>
                <SelectTrigger
                  id="mapping-status"
                  className="w-full"
                  aria-invalid={!!errors.status}
                >
                  <SelectValue placeholder={t('shipping:mappings.status_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {MAPPABLE_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`shipping:status.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.status?.message && (
            <p className="text-xs text-destructive">{t(errors.status.message)}</p>
          )}
          <p className="text-xs text-muted-foreground">{t('shipping:mappings.branch_warning')}</p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="mapping-description">{t('shipping:mappings.description')}</Label>
          <Input
            id="mapping-description"
            maxLength={200}
            aria-invalid={!!errors.description}
            {...form.register('description')}
          />
          {errors.description?.message && (
            <p className="text-xs text-destructive">{t(errors.description.message)}</p>
          )}
        </div>
      </div>
    </FormDialog>
  )
}
