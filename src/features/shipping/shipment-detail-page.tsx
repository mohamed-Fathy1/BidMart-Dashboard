import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  FileText,
  FlaskConical,
  MapPin,
  RefreshCw,
  RotateCcw,
  Scale,
  Truck,
  XCircle,
} from 'lucide-react'
import type { ApiRejection } from '@/lib/axios'
import type { ShipmentDetail, ShipmentStatus, WeightChargeResult } from '@/types/api'
import { format } from '@/lib/format'
import { isMappableStatus } from '@/features/shipping/shipping.schema'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { Can } from '@/components/permissions/can'
import { PageHeader } from '@/components/shared/page-header'
import { DetailCard } from '@/components/shared/detail-card'
import { DetailField } from '@/components/shared/detail-field'
import { DetailPageSkeleton } from '@/components/shared/detail-page-skeleton'
import { StatusBadge } from '@/components/shared/status-badge'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Timeline, type TimelineItem } from '@/components/shared/timeline'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useRefreshTrackingMutation,
  useRetryShipmentMutation,
  useShipmentDetailQuery,
  useShipmentLabelMutation,
  useSimulateTrackingMutation,
  useStatusMappingsQuery,
} from '@/features/shipping/shipping.queries'
import { SimulateTrackingDialog } from '@/features/shipping/simulate-tracking-dialog'
import { WeightDiscrepancyDialog } from '@/features/shipping/weight-discrepancy-dialog'

interface ShipmentDetailPageProps {
  id: string
}

const SIMULATOR_BUILD =
  import.meta.env.DEV || import.meta.env.VITE_SHIPPING_SIMULATOR === 'true'
const SIMULATOR_OFF_KEY = 'bidmart-shipping-simulator-off'

function readSimulatorOff(): boolean {
  try {
    return sessionStorage.getItem(SIMULATOR_OFF_KEY) === '1'
  } catch {
    return false
  }
}

function writeSimulatorOff() {
  try {
    sessionStorage.setItem(SIMULATOR_OFF_KEY, '1')
  } catch {
    // Storage blocked: the control stays hidden until this page unmounts.
  }
}

/**
 * Weight charges are not idempotent and cannot be listed or reversed, so a
 * charge made in this tab locks the action for that shipment until reload.
 */
const weightChargesThisSession = new Map<string, WeightChargeResult>()
/** Charges whose request failed without a clear answer; one may exist at the server. */
const weightUncertainThisSession = new Set<string>()

const TERMINAL: readonly ShipmentStatus[] = ['DELIVERED', 'RETURNED_TO_SELLER', 'CANCELLED']

/**
 * A stored tracking event that failed to apply is never retried. When the
 * newest event maps to a status the shipment does not have, show it so the
 * operator can escalate.
 */
function findStatusMismatch(
  detail: ShipmentDetail,
  mappings: { updateCode: string; status: ShipmentStatus }[] | undefined,
) {
  if (!mappings || detail.events.length === 0 || TERMINAL.includes(detail.status)) return null
  const latest = detail.events.reduce((a, b) => (a.occurredAt >= b.occurredAt ? a : b))
  const mapped = mappings.find((m) => m.updateCode === latest.updateCode.trim().toUpperCase())
  if (!mapped || !isMappableStatus(mapped.status) || mapped.status === detail.status) return null
  return { code: latest.updateCode, mapped: mapped.status }
}

export function ShipmentDetailPage({ id }: ShipmentDetailPageProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: detail, isLoading, error, refetch } = useShipmentDetailQuery(id)
  const { data: mappings } = useStatusMappingsQuery()

  const canViewReports = usePermission(PERMISSIONS.reports.view)

  const [retryOpen, setRetryOpen] = useState(false)
  const [simulateOpen, setSimulateOpen] = useState(false)
  const [weightOpen, setWeightOpen] = useState(false)
  const [simulatorOff, setSimulatorOff] = useState(readSimulatorOff)
  const [weightResult, setWeightResult] = useState<WeightChargeResult | null>(
    () => weightChargesThisSession.get(id) ?? null,
  )
  const [weightUncertain, setWeightUncertain] = useState(() => weightUncertainThisSession.has(id))

  const labelMutation = useShipmentLabelMutation()
  const retryMutation = useRetryShipmentMutation()
  const refreshMutation = useRefreshTrackingMutation()
  const simulateMutation = useSimulateTrackingMutation(() => {
    writeSimulatorOff()
    setSimulatorOff(true)
    setSimulateOpen(false)
  })

  const goBack = () => navigate({ to: '/shipping/shipments' })

  if (isLoading) return <DetailPageSkeleton cards={4} hero={false} />
  if (error || !detail) {
    const notFound = (error as ApiRejection | null)?.code === 'SHIPMENT_NOT_FOUND'
    return (
      <div className="space-y-6">
        <PageHeader title={t('shipping:detail.title')} onBack={goBack} />
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 py-10 text-sm text-muted-foreground">
            <AlertCircle className="size-4 text-destructive" aria-hidden />
            {notFound ? t('shipping:errors.shipment_not_found') : t('shipping:errors.detail_failed')}
            {!notFound && (
              <Button size="sm" variant="outline" onClick={() => void refetch()}>
                {t('shipping:actions.retry_load')}
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  const mismatch = findStatusMismatch(detail, mappings)
  const showSimulator = SIMULATOR_BUILD && !simulatorOff && !!detail.trackingNumber
  const shippingFees = detail.orders.reduce((sum, o) => sum + o.shippingFee, 0)

  function openLabel() {
    // Open the tab inside the click so popup blockers allow it, then point it at the URL.
    const tab = window.open('', '_blank')
    labelMutation.mutate(id, {
      onSuccess: (label) => {
        if (tab) {
          tab.opener = null
          tab.location.href = label.labelUrl
        } else {
          window.open(label.labelUrl, '_blank', 'noopener,noreferrer')
        }
      },
      onError: () => tab?.close(),
    })
  }

  const timelineItems: TimelineItem[] = [...detail.events]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .map((e, i) => ({
      id: `${e.updateCode}-${e.occurredAt}-${i}`,
      icon: e.location ? MapPin : Truck,
      tone: i === 0 ? 'info' : 'neutral',
      title: e.description,
      subtitle: (
        <span className="inline-flex flex-wrap items-center gap-x-2">
          <span className="font-mono tabular-nums" dir="ltr">{e.updateCode}</span>
          {e.location && <span>{e.location}</span>}
        </span>
      ),
      at: e.occurredAt,
    }))

  const actions = (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={openLabel}
        disabled={!detail.labelAvailable || labelMutation.isPending}
      >
        <FileText className="size-4" />
        {t('shipping:actions.label')}
      </Button>
      <Can permission={PERMISSIONS.shipments.manage}>
        <Button
          size="sm"
          variant="outline"
          onClick={() => refreshMutation.mutate(id)}
          disabled={!detail.trackingNumber || refreshMutation.isPending}
        >
          <RefreshCw className={refreshMutation.isPending ? 'size-4 animate-spin' : 'size-4'} />
          {t('shipping:actions.refresh')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setWeightOpen(true)}
          disabled={detail.orders.length === 0 || weightUncertain}
          title={weightUncertain ? t('shipping:weight.uncertain') : undefined}
        >
          <Scale className="size-4" />
          {weightResult
            ? t('shipping:actions.weight_charged')
            : weightUncertain
              ? t('shipping:actions.weight_uncertain')
              : t('shipping:actions.weight')}
        </Button>
        {showSimulator && (
          <Button size="sm" variant="outline" onClick={() => setSimulateOpen(true)}>
            <FlaskConical className="size-4" />
            {t('shipping:actions.simulate')}
          </Button>
        )}
        {detail.status === 'CREATION_FAILED' && (
          <Button size="sm" onClick={() => setRetryOpen(true)}>
            <RotateCcw className="size-4" />
            {t('shipping:actions.retry')}
          </Button>
        )}
      </Can>
    </>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          detail.trackingNumber
            ? t('shipping:detail.title_with_tracking', { tracking: detail.trackingNumber })
            : t('shipping:detail.title')
        }
        badge={<StatusBadge type="shipment" status={detail.status} />}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="text-foreground">{detail.recipientName ?? '—'}</span>
            <span aria-hidden>·</span>
            <span>{detail.destinationCity ?? '—'}</span>
            <span aria-hidden>·</span>
            <span className="font-mono tabular-nums">{format.dateTime(detail.createdAt)}</span>
          </span>
        }
        onBack={goBack}
        actions={actions}
      />

      {detail.needsAttention && (
        <Notice title={t('shipping:detail.needs_attention_title')}>
          {t('shipping:detail.needs_attention_body')}
        </Notice>
      )}

      {mismatch && (
        <Notice title={t('shipping:detail.mismatch_title')}>
          {t('shipping:detail.mismatch_body', {
            code: mismatch.code,
            mapped: t(`shipping:status.${mismatch.mapped}`),
            current: t(`shipping:status.${detail.status}`),
          })}
        </Notice>
      )}

      {(detail.lastError || detail.pickupError) && (
        <Card className="border-s-4 border-s-red-500">
          <CardHeader>
            <CardTitle className="text-[length:var(--type-h3-size)] font-[number:var(--type-h3-weight)]">
              {t('shipping:detail.errors')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4">
              {detail.lastError && (
                <DetailField
                  label={t('shipping:fields.last_error')}
                  value={<span className="text-red-700" dir="auto">{detail.lastError}</span>}
                />
              )}
              {detail.pickupError && (
                <DetailField
                  label={t('shipping:fields.pickup_error')}
                  value={
                    <span className="space-y-1">
                      <span className="block text-red-700" dir="auto">{detail.pickupError}</span>
                      <span className="block text-xs text-muted-foreground">
                        {t('shipping:detail.pickup_error_hint')}
                      </span>
                    </span>
                  }
                />
              )}
            </dl>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <DetailCard title={t('shipping:detail.summary')} columns={2} className="lg:col-span-2">
          <DetailField
            label={t('shipping:fields.tracking')}
            value={detail.trackingNumber ? <span dir="ltr">{detail.trackingNumber}</span> : null}
            mono
          />
          <DetailField
            label={t('shipping:fields.weight')}
            value={t('shipping:units.kg', { value: format.number(detail.weightKg) })}
            mono
          />
          <DetailField label={t('shipping:fields.product_group')} value={detail.productGroup} />
          <DetailField
            label={t('shipping:fields.pieces')}
            value={detail.numberOfPieces != null ? format.number(detail.numberOfPieces) : null}
            mono
          />
          <DetailField
            label={t('shipping:fields.pickup_date')}
            value={detail.pickupDate ? format.calendarDate(detail.pickupDate) : null}
          />
          <DetailField
            label={t('shipping:fields.handling_deadline')}
            value={detail.handlingDeadlineAt ? format.dateTime(detail.handlingDeadlineAt) : null}
            mono
          />
          <DetailField
            label={t('shipping:fields.ready_at')}
            value={detail.readyAt ? format.dateTime(detail.readyAt) : null}
            mono
          />
          <DetailField
            label={t('shipping:fields.shipped_at')}
            value={detail.shippedAt ? format.dateTime(detail.shippedAt) : null}
            mono
          />
          <DetailField
            label={t('shipping:fields.delivered_at')}
            value={detail.deliveredAt ? format.dateTime(detail.deliveredAt) : null}
            mono
          />
        </DetailCard>

        <DetailCard title={t('shipping:detail.money')} columns={1}>
          <DetailField
            label={t('shipping:fields.aramex_cost')}
            value={detail.aramexCost != null ? format.currency(detail.aramexCost) : null}
            mono
          />
          <DetailField
            label={t('shipping:fields.shipping_fees')}
            value={format.currency(shippingFees)}
            mono
          />
          <DetailField
            label={t('shipping:fields.retained_shipping')}
            value={format.currency(detail.retainedShippingAmount)}
            mono
          />
        </DetailCard>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-[length:var(--type-h3-size)] font-[number:var(--type-h3-weight)]">
            {t('shipping:detail.orders', { count: detail.orders.length })}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {detail.orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  {canViewReports ? (
                    <Link
                      to="/reports/financial"
                      search={{ order: o.id }}
                      className="font-mono text-sm tabular-nums text-primary hover:underline"
                      dir="ltr"
                    >
                      {o.ref}
                    </Link>
                  ) : (
                    <span className="font-mono text-sm tabular-nums text-foreground" dir="ltr">
                      {o.ref}
                    </span>
                  )}
                  <p className="truncate text-xs text-muted-foreground">{o.productTitle ?? '—'}</p>
                </div>
                <StatusBadge type="orderStatus" status={o.status} />
                <span className="w-20 text-end font-mono text-sm tabular-nums text-muted-foreground">
                  {t('shipping:units.kg', { value: format.number(o.weightKg) })}
                </span>
                <span className="w-28 text-end font-mono text-sm tabular-nums text-foreground">
                  {format.currency(o.shippingFee)}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[length:var(--type-h3-size)] font-[number:var(--type-h3-weight)]">
            {t('shipping:detail.timeline')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Timeline items={timelineItems} emptyLabel={t('shipping:detail.timeline_empty')} />
        </CardContent>
      </Card>

      <IntegrationLog logs={detail.logs} />

      <ConfirmDialog
        open={retryOpen}
        onOpenChange={setRetryOpen}
        title={t('shipping:retry.title')}
        description={t('shipping:retry.description')}
        confirmLabel={t('shipping:retry.confirm')}
        isLoading={retryMutation.isPending}
        onConfirm={() => retryMutation.mutate(id, { onSettled: () => setRetryOpen(false) })}
      />

      {showSimulator && (
        <SimulateTrackingDialog
          key={simulateOpen ? 'open' : 'closed'}
          open={simulateOpen}
          onOpenChange={setSimulateOpen}
          isLoading={simulateMutation.isPending}
          onSubmit={(updateCode) =>
            simulateMutation.mutate(
              { id, updateCode },
              { onSuccess: () => setSimulateOpen(false) },
            )
          }
        />
      )}

      <WeightDiscrepancyDialog
        open={weightOpen}
        onOpenChange={setWeightOpen}
        shipmentId={id}
        declaredWeightKg={detail.weightKg}
        result={weightResult}
        onCharged={(res) => {
          weightChargesThisSession.set(id, res)
          setWeightResult(res)
        }}
        onUncertain={() => {
          weightUncertainThisSession.add(id)
          setWeightUncertain(true)
          setWeightOpen(false)
        }}
      />
    </div>
  )
}

interface NoticeProps {
  title: string
  children: string
}

function Notice({ title, children }: NoticeProps) {
  return (
    <div
      role="status"
      className="flex gap-3 rounded-xl bg-amber-50 px-4 py-3 text-amber-900 ring-1 ring-amber-200/70"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs">{children}</p>
      </div>
    </div>
  )
}

interface IntegrationLogProps {
  logs: ShipmentDetail['logs']
}

function IntegrationLog({ logs }: IntegrationLogProps) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardContent className="py-0">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4">
            <span className="space-y-0.5">
              <span className="block text-sm font-medium text-foreground">
                {t('shipping:log.title', { count: logs.length })}
              </span>
              <span className="block text-xs text-amber-700">{t('shipping:log.personal_data')}</span>
            </span>
            <ChevronDown
              className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-hover) ease-(--ease-default) group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <div className="space-y-4 pb-5">
            {logs.length === 0 && (
              <p className="text-sm text-muted-foreground">{t('shipping:log.empty')}</p>
            )}
            {logs.map((log, i) => (
              <div key={`${log.createdAt}-${i}`} className="space-y-2 rounded-lg border border-border p-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  {log.success ? (
                    <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
                  ) : (
                    <XCircle className="size-4 text-red-600" aria-hidden />
                  )}
                  <span className="font-mono text-foreground" dir="ltr">{log.operation}</span>
                  <span className="text-xs text-muted-foreground">
                    {log.success ? t('shipping:log.success') : t('shipping:log.failed')}
                  </span>
                  <span className="ms-auto font-mono text-xs tabular-nums text-muted-foreground">
                    {format.dateTime(log.createdAt)}
                  </span>
                </div>
                {log.error && <p className="text-xs text-red-700" dir="auto">{log.error}</p>}
                <LogPayload label={t('shipping:log.request')} payload={log.request} />
                <LogPayload label={t('shipping:log.response')} payload={log.response} />
              </div>
            ))}
          </div>
        </details>
      </CardContent>
    </Card>
  )
}

interface LogPayloadProps {
  label: string
  payload: Record<string, unknown> | null
}

function LogPayload({ label, payload }: LogPayloadProps) {
  if (!payload) return null
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <pre
        dir="ltr"
        className="max-h-64 overflow-auto rounded-md bg-muted px-3 py-2 font-mono text-xs leading-relaxed text-foreground"
      >
        {JSON.stringify(payload, null, 2)}
      </pre>
    </div>
  )
}
