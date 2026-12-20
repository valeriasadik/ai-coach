import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export type TagVariant = 'neutral' | 'accent'

const VARIANT_CLASSES: Record<TagVariant, string> = {
  neutral: 'bg-ground text-ink-soft',
  accent: 'bg-accent-soft text-ink',
}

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
        'inline-block rounded-full px-2.5 py-0.5 text-caption font-semibold whitespace-nowrap',
        VARIANT_CLASSES[variant],
      )}
    >
      {children}
    </span>
  )
}
