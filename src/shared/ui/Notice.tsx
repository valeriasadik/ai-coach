import { clsx } from 'clsx'
import type { ReactNode } from 'react'

type NoticeProps = {
  /** alert: something is wrong or needs a decision. info: worth knowing. */
  variant?: 'alert' | 'info'
  children: ReactNode
  className?: string
}

export function Notice({ variant = 'alert', children, className }: NoticeProps) {
  return (
    <div
      role={variant === 'alert' ? 'alert' : 'status'}
      className={clsx(
        'border-3 border-ink px-4 py-3 text-left text-sm font-semibold shadow-pressed',
        variant === 'alert' ? 'bg-red text-ink' : 'bg-paper text-ink',
        className,
      )}
    >
      {children}
    </div>
  )
}
