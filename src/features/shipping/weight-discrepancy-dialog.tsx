import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import type { WeightChargeResult } from '@/types/api'
import { format } from '@/lib/format'
import { extractApiErrorCode } from '@/lib/axios'
import { FormDialog } from '@/components/shared/form-dialog'
import { DetailField } from '@/components/shared/detail-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  weightDiscrepancySchema,
  type WeightDiscrepancyValues,
} from '@/features/shipping/shipping.schema'
import { useWeightDiscrepancyMutation } from '@/features/shipping/shipping.queries'

interface WeightDiscrepancyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  shipmentId: string
  declaredWeightKg: number
  /** Set once a charge went through; the dialog then only shows the result. */
  result: WeightChargeResult | null
  onCharged: (result: WeightChargeResult) => void
  /** The request failed without a clear answer; a charge may exist, so the action locks. */
  onUncertain: () => void
}

const EMPTY: WeightDiscrepancyValues = { chargedWeightKg: '', amount: '', note: '' }

export function WeightDiscrepancyDialog({
  open,
  onOpenChange,
  shipmentId,
  declaredWeightKg,
  result,
  onCharged,
  onUncertain,
}: WeightDiscrepancyDialogProps) {
  const { t } = useTranslation()
  // When the review step opened. The review and charge steps share one submit button,
  // so a double-click must not skip the review.
  const [reviewSince, setReviewSince] = useState<number | null>(null)
  const confirming = reviewSince !== null
  const mutation = useWeightDiscrepancyMutation()
  const form = useForm<WeightDiscrepancyValues>({
    resolver: zodResolver(weightDiscrepancySchema),
    defaultValues: EMPTY,
  })
  const { errors } = form.formState

  function handleOpenChange(next: boolean) {
    if (!next) {
      setReviewSince(null)
      if (!result) form.reset(EMPTY)
    }
    onOpenChange(next)
  }

  if (result) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('shipping:weight.result_title')}</DialogTitle>
            <DialogDescription>{t('shipping:weight.result_description')}</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-2 gap-4">
            <DetailField
              label={t('shipping:weight.charged_amount')}
              value={format.currency(result.amount, { currency: result.currencyCode })}
              mono
            />
            <DetailField
              label={t('shipping:weight.collected_amount')}
              value={format.currency(result.collectedAmount, { currency: result.currencyCode })}
              mono
            />
          </dl>
          {result.collectedAmount < result.amount && (
            <p className="text-xs text-muted-foreground">
              {t('shipping:weight.remainder_hint', {
                amount: format.currency(result.amount - result.collectedAmount, {
                  currency: result.currencyCode,
                }),
              })}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => handleOpenChange(false)}>
              {t('shipping:actions.close')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  const values = form.getValues()

  const submit = form.handleSubmit((v, event) => {
    const at = event?.timeStamp ?? 0
    if (reviewSince === null) {
      setReviewSince(at)
      return
    }
    if (at - reviewSince < 600) return
    mutation.mutate(
      {
        id: shipmentId,
        payload: {
          chargedWeightKg: Number(v.chargedWeightKg),
          amount: Number(v.amount),
          note: v.note.trim(),
        },
      },
      {
        onSuccess: (res) => {
          setReviewSince(null)
          onCharged(res)
        },
        onError: (error) => {
          const status = (error as { status?: number }).status
          if (!extractApiErrorCode(error) || status === undefined || status >= 500) {
            setReviewSince(null)
            onUncertain()
          }
        },
      },
    )
  })

  return (
    <FormDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t('shipping:weight.title')}
      description={t('shipping:weight.description', {
        weight: t('shipping:units.kg', { value: format.number(declaredWeightKg) }),
      })}
      onSubmit={submit}
      submitLabel={confirming ? t('shipping:weight.confirm_submit') : t('shipping:weight.review')}
      isLoading={mutation.isPending}
      size="sm"
      suppressInitialFocus
    >
      {confirming ? (
        <div className="space-y-4">
          <div className="flex gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200/70">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
            <p>{t('shipping:weight.not_idempotent')}</p>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            <DetailField
              label={t('shipping:weight.charged_weight')}
              value={t('shipping:units.kg', { value: format.number(Number(values.chargedWeightKg)) })}
              mono
            />
            <DetailField
              label={t('shipping:weight.amount')}
              value={format.currency(Number(values.amount))}
              mono
            />
            <DetailField label={t('shipping:weight.note')} value={values.note} span={2} />
          </dl>
          <Button type="button" variant="ghost" size="sm" onClick={() => setReviewSince(null)}>
            {t('shipping:actions.edit_values')}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="weight-charged">{t('shipping:weight.charged_weight')}</Label>
            <Input
              id="weight-charged"
              inputMode="decimal"
              dir="ltr"
              className="font-mono tabular-nums"
              aria-invalid={!!errors.chargedWeightKg}
              {...form.register('chargedWeightKg')}
            />
            {errors.chargedWeightKg?.message && (
              <p className="text-xs text-destructive">{t(errors.chargedWeightKg.message)}</p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="weight-amount">{t('shipping:weight.amount')}</Label>
            <Input
              id="weight-amount"
              inputMode="decimal"
              dir="ltr"
              className="font-mono tabular-nums"
              aria-invalid={!!errors.amount}
              {...form.register('amount')}
            />
            {errors.amount?.message && (
              <p className="text-xs text-destructive">{t(errors.amount.message)}</p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="weight-note">{t('shipping:weight.note')}</Label>
            <Textarea
              id="weight-note"
              rows={3}
              maxLength={500}
              aria-invalid={!!errors.note}
              {...form.register('note')}
            />
            {errors.note?.message && (
              <p className="text-xs text-destructive">{t(errors.note.message)}</p>
            )}
          </div>
        </div>
      )}
    </FormDialog>
  )
}
