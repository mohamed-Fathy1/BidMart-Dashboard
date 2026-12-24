import { afterEach, describe, expect, it, vi } from 'vitest'
import { fileApi } from '@/lib/axios'
import { exportReport } from './reports.api'

const resolvedWindow = { startDate: '2026-11-24', endDate: '2026-12-23' }

function captureRequest(headers: Record<string, string> = {}) {
  const requested: string[] = []
  vi.spyOn(fileApi.defaults, 'adapter', 'get').mockReturnValue(async (config) => {
    requested.push(fileApi.getUri(config).split('/admin')[1]!)
    return { data: new Blob(['file']), status: 200, statusText: 'OK', headers, config }
  })
  return requested
}

afterEach(() => vi.restoreAllMocks())

describe('exportReport', () => {
  it('requests each report at its own path and names the file after the window', async () => {
    const requested = captureRequest()

    const files = [
      await exportReport('financial', { status: 'COMPLETED' }, 'xlsx', resolvedWindow),
      await exportReport('ratingsReviews', { rating: 5 }, 'pdf', resolvedWindow),
      await exportReport('ratingsSellers', { sellerName: 'noor' }, 'xlsx', resolvedWindow),
      await exportReport('orders', { group: 'REFUNDED' }, 'pdf', resolvedWindow),
      await exportReport('livestreams', { sortBy: 'SALES' }, 'xlsx', resolvedWindow),
    ]

    expect(requested).toEqual([
      '/reports/financial/export?status=COMPLETED&format=xlsx',
      '/reports/ratings/export?rating=5&format=pdf',
      '/reports/ratings/sellers/export?sellerName=noor&format=xlsx',
      '/reports/orders/export?group=REFUNDED&format=pdf',
      '/reports/livestreams/export?sortBy=SALES&format=xlsx',
    ])
    expect(files.map((file) => file.filename)).toEqual([
      'financial-report_2026-11-24_2026-12-23.xlsx',
      'ratings-report_2026-11-24_2026-12-23.pdf',
      'seller-ratings-report_2026-11-24_2026-12-23.xlsx',
      'orders-report_2026-11-24_2026-12-23.pdf',
      'livestreams-report_2026-11-24_2026-12-23.xlsx',
    ])
  })

  it('leaves unset filters out of the request', async () => {
    const requested = captureRequest()
    await exportReport('orders', { group: undefined }, 'xlsx', undefined)
    expect(requested).toEqual(['/reports/orders/export?format=xlsx'])
  })
})
