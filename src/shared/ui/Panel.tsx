import { clsx } from 'clsx'
import type { ComponentPropsWithRef, ReactNode } from 'react'

type PanelProps = Omit<ComponentPropsWithRef<'section'>, 'title'> & {
  title?: ReactNode
  /** Rendered on the right of the title row, for a tag or an action. */
  aside?: ReactNode
}

/** The container for every block of content: paper, a black outline and a hard shadow. */
export function Panel({ title, aside, className, children, ...props }: PanelProps) {
  return (
    <section
      className={clsx('border-3 border-ink bg-paper p-4 text-left shadow-hard sm:p-6', className)}
      {...props}
    >
      {(title || aside) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <SectionTitle>{title}</SectionTitle>}
          {aside}
        </header>
      )}
      {children}
    </section>
  )
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="m-0 text-section font-bold tracking-label uppercase">{children}</h2>
}
