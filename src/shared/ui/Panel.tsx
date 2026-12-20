import { clsx } from 'clsx'
import type { ComponentPropsWithRef, ReactNode } from 'react'

type PanelProps = Omit<ComponentPropsWithRef<'section'>, 'title'> & {
  title?: ReactNode
  /** Rendered on the right of the title row, for a tag or an action. */
  aside?: ReactNode
  /** Less padding, for cards that hold a chart or a table edge to edge. */
  tight?: boolean
}

/** A card: surface, soft corners, no border. The container for every block of content. */
export function Panel({ title, aside, tight = false, className, children, ...props }: PanelProps) {
  return (
    <section
      className={clsx('rounded-card bg-surface text-left', tight ? 'p-4' : 'p-5', className)}
      {...props}
    >
      {(title || aside) && (
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <SectionTitle>{title}</SectionTitle>}
          {aside}
        </header>
      )}
      {children}
    </section>
  )
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="m-0 text-section font-semibold">{children}</h2>
}
