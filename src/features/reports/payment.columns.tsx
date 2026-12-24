import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import {
  MyFatoorahAmountValue,
  MyFatoorahStatusValue,
  PaymentMethodValue,
} from '@/features/reports/payment-values'
import { IdValue } from '@/features/reports/report-cells'
import type { OrderPaymentFields } from '@/types/api'

/** The payment columns the Financial and Orders reports share. */
export function paymentColumns<TRow extends OrderPaymentFields>(t: TFunction): ColumnDef<TRow>[] {
  return [
    {
      id: 'paymentMethod',
      header: t('reports:payment.method'),
      cell: ({ row }) => <PaymentMethodValue method={row.original.paymentMethod} />,
    },
    {
      id: 'myFatoorahStatus',
      header: t('reports:payment.status'),
      cell: ({ row }) => <MyFatoorahStatusValue status={row.original.myFatoorahStatus} />,
    },
    {
      id: 'myFatoorahInvoiceId',
      header: t('reports:payment.invoice_id'),
      cell: ({ row }) => <IdValue id={row.original.myFatoorahInvoiceId} />,
    },
    {
      id: 'myFatoorahPaymentId',
      header: t('reports:payment.payment_id'),
      cell: ({ row }) => <IdValue id={row.original.myFatoorahPaymentId} />,
    },
    {
      id: 'myFatoorahAmount',
      header: () => (
        <span className="block text-end" title={t('reports:payment.amount_hint')}>
          {t('reports:payment.amount')}
        </span>
      ),
      cell: ({ row }) => (
        <div className="text-end">
          <MyFatoorahAmountValue amount={row.original.myFatoorahAmount} />
        </div>
      ),
    },
  ]
}
