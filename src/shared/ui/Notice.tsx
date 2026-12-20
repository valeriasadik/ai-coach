import { clsx } from 'clsx'
import type { ReactNode } from 'react'

type NoticeProps = {
  /** alert: something went wrong or needs a decision. info: worth knowing. */
  variant?: 'alert' | 'info'
  children: ReactNode
  className?: string
}

export function Notice({ variant = 'alert', children, className }: NoticeProps) {
  return (
    <div
      role={variant === 'alert' ? 'alert' : 'status'}
      className={clsx(
        'rounded-control px-4 py-3 text-left text-sm text-ink',
        variant === 'alert' ? 'bg-danger-soft' : 'bg-accent-soft',
        className,
      )}
    >
      {children}
    </div>
  )
}
