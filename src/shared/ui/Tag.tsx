import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export type TagVariant = 'neutral' | 'blue' | 'red' | 'yellow'

const VARIANT_CLASSES: Record<TagVariant, string> = {
  neutral: 'bg-paper text-ink',
  blue: 'bg-blue text-paper',
  red: 'bg-red text-ink',
  yellow: 'bg-yellow text-ink',
}

/** A hard-edged label for status, not a soft pill. */
export function Tag({
  variant = 'neutral',
  children,
}: {
  variant?: TagVariant
  children: ReactNode
}) {
  return (
    <span
      className={clsx(
        'inline-block border-2 border-ink px-2 py-0.5 text-tag font-bold tracking-tag whitespace-nowrap uppercase',
        VARIANT_CLASSES[variant],
      )}
    >
      {children}
    </span>
  )
}
