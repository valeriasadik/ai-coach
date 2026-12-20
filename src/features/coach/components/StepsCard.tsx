import type { ReactNode } from 'react'

/** One numbered step of the set-up, in the order the reel asks: exercise, height, video. */
export function Step({
  number,
  title,
  children,
}: {
  number: number
  title: string
  children: ReactNode
}) {
  return (
    <section aria-label={title} className="rounded-card bg-surface p-5">
      <h2 className="m-0 mb-3 flex items-center gap-3 text-section font-semibold">
        <span
          aria-hidden="true"
          className="flex size-7 items-center justify-center rounded-full bg-accent-soft text-label font-bold text-accent"
        >
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}
