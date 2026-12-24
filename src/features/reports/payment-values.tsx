import { useTranslation } from 'react-i18next'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyCell } from '@/features/reports/report-cells'
import { format } from '@/lib/format'
import type { OrderPaymentFields } from '@/types/api'

/* The payment fields as the report tables and the order sheet show them. */

export function PaymentMethodValue({ method }: { method: OrderPaymentFields['paymentMethod'] }) {
  const { t } = useTranslation()
  if (!method) return <EmptyCell />
  return <>{t(`reports:payment_method.${method}`, { defaultValue: method })}</>
}

export function MyFatoorahStatusValue({
  status,
}: {
  status: OrderPaymentFields['myFatoorahStatus']
}) {
  return status ? <StatusBadge type="myFatoorah" status={status} /> : <EmptyCell />
}

export function MyFatoorahIdValue({ id }: { id: string | null }) {
  if (!id) return <EmptyCell />
  return (
    <bdi dir="ltr" className="min-w-0 break-all font-mono text-xs">
      {id}
    </bdi>
  )
}

/** No currency code: the amount is in the MyFatoorah account's currency, not the order's. */
export function MyFatoorahAmountValue({ amount }: { amount: number | null }) {
  if (amount == null) return <EmptyCell />
  return <span className="font-mono tabular-nums">{format.number(amount)}</span>
}
