import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface NoticeProps {
  title: string
  children: ReactNode
}

/** Amber page-level notice for a state the admin should act on. */
export function Notice({ title, children }: NoticeProps) {
  return (
    <div
      role="status"
      className="flex gap-3 rounded-xl bg-amber-50 px-4 py-3 text-amber-900 ring-1 ring-amber-200/70"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{title}</p>
        <div className="text-xs">{children}</div>
      </div>
    </div>
  )
}
