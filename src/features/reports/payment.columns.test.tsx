import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DataTable } from '@/components/data-table/data-table'
import type { OrderPaymentFields } from '@/types/api'
import { paymentColumns } from './payment.columns'

const t = ((key: string) => key) as unknown as Parameters<typeof paymentColumns>[0]

function cellTexts(row: OrderPaymentFields) {
  render(<DataTable columns={paymentColumns(t)} data={[row]} />)
  return screen.getAllByRole('cell').map((cell) => cell.textContent)
}

describe('paymentColumns', () => {
  it('keeps the payment id intact and prints the amount without a currency', () => {
    expect(
      cellTexts({
        paymentMethod: 'CARD',
        myFatoorahInvoiceId: '7520591',
        myFatoorahPaymentId: '07077520591404560472',
        myFatoorahStatus: 'SUCCESS',
        myFatoorahAmount: 3.724,
      }),
    ).toEqual([
      'reports:payment_method.CARD',
      'reports:myfatoorah_status.SUCCESS',
      '7520591',
      '07077520591404560472',
      '3.724',
    ])
  })

  it('shows the empty mark for a wallet order MyFatoorah never saw', () => {
    expect(
      cellTexts({
        paymentMethod: 'WALLET',
        myFatoorahInvoiceId: null,
        myFatoorahPaymentId: null,
        myFatoorahStatus: null,
        myFatoorahAmount: null,
      }),
    ).toEqual([
      'reports:payment_method.WALLET',
      'reports:common.none',
      'reports:common.none',
      'reports:common.none',
      'reports:common.none',
    ])
  })
})
