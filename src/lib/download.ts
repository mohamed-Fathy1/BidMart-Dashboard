/**
 * Browser-side file saving for endpoints that answer with a file body.
 */

import type { ReportDateRange } from '@/types/api'

/**
 * The name for a report export. The API does not expose `Content-Disposition`
 * to CORS, so the client builds it. Follows the server's
 * `<base>_<startDate>_<endDate>.<ext>` pattern when the window is known.
 */
export function reportExportFilename(
  base: string,
  extension: string,
  resolvedWindow: ReportDateRange | undefined,
): string {
  if (!resolvedWindow) return `${base}.${extension}`
  return `${base}_${resolvedWindow.startDate}_${resolvedWindow.endDate}.${extension}`
}

/** Trigger a download of `blob` under `filename` and release the object URL. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  // Defer the revoke so the click has time to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 1_000)
}
