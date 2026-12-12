import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import type { ShippingCase } from '@/types/api'
import { extractApiErrorCode } from '@/lib/axios'
import { format } from '@/lib/format'
import { i18n } from '@/lib/i18n'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { DetailField } from '@/components/shared/detail-field'
import { StatusBadge } from '@/components/shared/status-badge'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  resolveCaseSchema,
  type ResolveCaseValues,
} from '@/features/shipping/shipping.schema'
import { useResolveShippingCaseMutation } from '@/features/shipping/shipping.queries'

interface ShippingCaseSheetProps {
  shippingCase: ShippingCase | null
  /** Other cases on the same order in the loaded page, to avoid paying twice. */
  siblingCount: number
  /** Credits already paid by earlier resolved cases on the same order. */
  priorPaid: number
  onClose: () => void
}

const EMPTY: ResolveCaseValues = { refundToBuyer: '0', refundToSeller: '0', note: '' }

export function ShippingCaseSheet({ shippingCase, siblingCount, priorPaid, onClose }: ShippingCaseSheetProps) {
  const { t } = useTranslation()
  return (
    <Sheet open={!!shippingCase} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={i18n.dir() === 'rtl' ? 'left' : 'right'}
        className="w-full gap-0 overflow-y-auto bg-card sm:max-w-xl"
        onOpenAutoFocus={(e) => {
          // The operator reads the report before deciding; focusing the credit input selects its value.
          e.preventDefault()
          const heading = e.currentTarget instanceof HTMLElement
            ? e.currentTarget.querySelector('[data-slot="sheet-title"]')
            : null
          if (heading instanceof HTMLElement) {
            heading.tabIndex = -1
            heading.focus()
          }
        }}
      >
        {shippingCase && (
          <>
            <SheetHeader className="border-b border-border">
              <SheetTitle className="flex flex-wrap items-center gap-2">
                {t(`shipping:case_kind.${shippingCase.kind}`)}
                <StatusBadge type="shippingCase" status={shippingCase.status} />
              </SheetTitle>
              <SheetDescription className="font-mono tabular-nums">
                {format.dateTime(shippingCase.createdAt)}
              </SheetDescription>
            </SheetHeader>
            <CaseBody
              key={shippingCase.id}
              shippingCase={shippingCase}
              siblingCount={siblingCount}
              priorPaid={priorPaid}
              onClose={onClose}
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

interface CaseBodyProps {
  shippingCase: ShippingCase
  siblingCount: number
  priorPaid: number
  onClose: () => void
}

function CaseBody({ shippingCase: c, siblingCount, priorPaid, onClose }: CaseBodyProps) {
  const { t } = useTranslation()
  const canViewReports = usePermission(PERMISSIONS.reports.view)
  const canManage = usePermission(PERMISSIONS.shipments.manage)
  const money = (v: number) => format.currency(v, { currency: c.currencyCode })

  return (
    <div className="space-y-6 px-6 py-5">
      <dl className="grid grid-cols-2 gap-4">
        <DetailField
          label={t('shipping:cases.fields.order')}
          value={
            canViewReports ? (
              <Link
                to="/reports/financial"
                search={{ order: c.orderId }}
                className="text-primary hover:underline"
                dir="ltr"
              >
                {c.orderRef}
              </Link>
            ) : (
              <span dir="ltr">{c.orderRef}</span>
            )
          }
          mono
        />
        <DetailField
          label={t('shipping:cases.fields.tracking')}
          value={
            c.trackingNumber && c.shipmentId ? (
              <Link
                to="/shipping/shipments/$shipmentId"
                params={{ shipmentId: c.shipmentId }}
                className="text-primary hover:underline"
                dir="ltr"
              >
                {c.trackingNumber}
              </Link>
            ) : (
              c.trackingNumber
            )
          }
          mono
        />
        <DetailField label={t('shipping:cases.fields.order_total')} value={money(c.orderTotal)} mono />
        <DetailField label={t('shipping:cases.fields.kind')} value={t(`shipping:case_kind.${c.kind}`)} />
        <DetailField
          label={t('shipping:cases.fields.description')}
          value={<span className="whitespace-pre-wrap" dir="auto">{c.description}</span>}
          span={2}
        />
      </dl>

      <section className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">
          {t('shipping:cases.fields.photos', { count: c.photoUrls.length })}
        </h3>
        {c.photoUrls.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('shipping:cases.no_photos')}</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {c.photoUrls.map((url, i) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="block overflow-hidden rounded-lg border border-border bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <img
                  src={url}
                  alt={t('shipping:cases.photo_alt', { index: i + 1 })}
                  className="aspect-square size-full object-cover"
                  loading="lazy"
                />
              </a>
            ))}
          </div>
        )}
      </section>

      {c.status === 'RESOLVED' ? (
        <dl className="grid grid-cols-2 gap-4 border-t border-border pt-5">
          <DetailField label={t('shipping:cases.fields.refund_buyer')} value={money(c.refundToBuyer ?? 0)} mono />
          <DetailField label={t('shipping:cases.fields.refund_seller')} value={money(c.refundToSeller ?? 0)} mono />
          <DetailField
            label={t('shipping:cases.fields.resolved_at')}
            value={c.resolvedAt ? format.dateTime(c.resolvedAt) : null}
            mono
          />
          <DetailField
            label={t('shipping:cases.fields.decision_note')}
            value={c.decisionNote ? <span className="whitespace-pre-wrap" dir="auto">{c.decisionNote}</span> : null}
            span={2}
          />
        </dl>
      ) : (
        canManage && <ResolveForm shippingCase={c} siblingCount={siblingCount} priorPaid={priorPaid} onDone={onClose} />
      )}
    </div>
  )
}

interface ResolveFormProps {
  shippingCase: ShippingCase
  siblingCount: number
  priorPaid: number
  onDone: () => void
}

function ResolveForm({ shippingCase: c, siblingCount, priorPaid, onDone }: ResolveFormProps) {
  const { t } = useTranslation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const mutation = useResolveShippingCaseMutation()
  const remaining = Math.max(0, Math.round((c.orderTotal - priorPaid) * 100) / 100)
  const form = useForm<ResolveCaseValues>({
    resolver: zodResolver(resolveCaseSchema(remaining)),
    defaultValues: EMPTY,
    mode: 'onChange',
  })
  const { errors } = form.formState
  const money = (v: number) => format.currency(v, { currency: c.currencyCode })

  const values = form.getValues()
  const buyer = Number(values.refundToBuyer) || 0
  const seller = Number(values.refundToSeller) || 0

  return (
    <>
      <form
        className="space-y-4 border-t border-border pt-5"
        onSubmit={form.handleSubmit(() => setConfirmOpen(true))}
      >
        <h3 className="text-sm font-medium text-foreground">{t('shipping:cases.resolve_title')}</h3>
        {siblingCount > 0 && (
          <p className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200/70">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600" aria-hidden />
            {t('shipping:cases.sibling_warning', { count: siblingCount })}
          </p>
        )}
        {priorPaid > 0 && (
          <p className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200/70">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600" aria-hidden />
            {t('shipping:cases.prior_paid_warning', {
              paid: money(priorPaid),
              remaining: money(remaining),
            })}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="case-refund-buyer">{t('shipping:cases.fields.refund_buyer')}</Label>
            <Input
              id="case-refund-buyer"
              inputMode="decimal"
              dir="ltr"
              className="font-mono tabular-nums"
              aria-invalid={!!errors.refundToBuyer}
              {...form.register('refundToBuyer', { deps: ['refundToSeller'] })}
            />
            {errors.refundToBuyer?.message && (
              <p className="text-xs text-destructive">{t(errors.refundToBuyer.message)}</p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="case-refund-seller">{t('shipping:cases.fields.refund_seller')}</Label>
            <Input
              id="case-refund-seller"
              inputMode="decimal"
              dir="ltr"
              className="font-mono tabular-nums"
              aria-invalid={!!errors.refundToSeller}
              {...form.register('refundToSeller')}
            />
            {errors.refundToSeller?.message && (
              <p className="text-xs text-destructive">
                {t(errors.refundToSeller.message, { total: money(remaining) })}
              </p>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {t('shipping:cases.funding_hint', { total: money(remaining) })}
        </p>
        <div className="grid gap-2">
          <Label htmlFor="case-note">{t('shipping:cases.fields.note')}</Label>
          <Textarea
            id="case-note"
            rows={4}
            maxLength={2000}
            aria-invalid={!!errors.note}
            {...form.register('note')}
          />
          {errors.note?.message && <p className="text-xs text-destructive">{t(errors.note.message)}</p>}
        </div>
        <div className="flex justify-end">
          <Button type="submit">{t('shipping:cases.resolve_review')}</Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('shipping:cases.confirm_title', { ref: c.orderRef })}
        description={
          buyer === 0 && seller === 0
            ? t('shipping:cases.confirm_no_money')
            : t('shipping:cases.confirm_description', { buyer: money(buyer), seller: money(seller) })
        }
        confirmLabel={t('shipping:cases.confirm_submit')}
        isLoading={mutation.isPending}
        onConfirm={() => {
          const v = form.getValues()
          mutation.mutate(
            {
              id: c.id,
              payload: {
                refundToBuyer: Number(v.refundToBuyer),
                refundToSeller: Number(v.refundToSeller),
                note: v.note.trim(),
              },
            },
            {
              onSuccess: () => {
                setConfirmOpen(false)
                onDone()
              },
              onError: (error) => {
                setConfirmOpen(false)
                if (extractApiErrorCode(error) === 'SHIPPING_CASE_ALREADY_RESOLVED') onDone()
              },
            },
          )
        }}
      />
    </>
  )
}
