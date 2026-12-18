import { clsx } from 'clsx'
import { formatDate } from '../../../shared/dates/format'
import type { NextSession as NextSessionInfo } from '../domain/schedule'

/** One line saying when to measure next. Yellow when it is time. */
export function NextSession({ next }: { next: NextSessionInfo }) {
  const due = next.status !== 'scheduled'
  return (
    <p
      className={clsx(
        'm-0 border-3 border-ink px-4 py-3 text-sm font-semibold shadow-pressed',
        due ? 'bg-yellow' : 'bg-paper',
      )}
    >
      {message(next)}
    </p>
  )
}

function message(next: NextSessionInfo): string {
  switch (next.status) {
    case 'none':
      return 'Take your first measurements. After that, every two weeks.'
    case 'scheduled':
      return `Next session: ${formatDate(next.dueDate)} (in ${next.daysLeft} ${next.daysLeft === 1 ? 'day' : 'days'}).`
    case 'due':
      return next.overdueDays === 0
        ? 'Measurements are due today.'
        : `Measurements are due: ${next.overdueDays} ${next.overdueDays === 1 ? 'day' : 'days'} overdue.`
  }
}
