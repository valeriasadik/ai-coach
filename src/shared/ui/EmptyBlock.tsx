import type { ReactNode } from 'react'

/** An empty state says what to do next. It is never a blank page. */
export function EmptyBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 border-3 border-ink bg-yellow px-6 py-10 text-center">
      <p className="m-0 font-display text-2xl leading-tight uppercase">{title}</p>
      <div className="max-w-note text-sm font-semibold">{children}</div>
    </div>
  )
}
