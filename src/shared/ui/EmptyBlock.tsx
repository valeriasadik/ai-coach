import type { ReactNode } from 'react'

/** An empty state says what to do next. It is never a blank page. */
export function EmptyBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card bg-surface px-6 py-10 text-center">
      <p className="m-0 text-section font-semibold">{title}</p>
      <div className="max-w-note text-sm text-ink-soft">{children}</div>
    </div>
  )
}
