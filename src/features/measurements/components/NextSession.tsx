import { format } from 'date-fns'
import { formatDate } from '../../../shared/dates/format'
import { parseIsoDate } from '../../../shared/dates/iso-date'
import type { NextSession as NextSessionInfo } from '../domain/schedule'

/** When to measure next, with the date as a small calendar badge. */
export function NextSession({ next }: { next: NextSessionInfo }) {
  return (
    <div className="flex items-center gap-3.5 rounded-control bg-accent-soft px-4 py-3.5">
      {next.status !== 'none' && (
        <div
          aria-hidden="true"
          className="flex size-11 shrink-0 flex-col items-center justify-center rounded-control bg-surface leading-none"
        >
          <span className="text-micro font-semibold text-accent uppercase">
            {format(parseIsoDate(next.dueDate), 'MMM')}
          </span>
          <span className="text-lg font-bold tabular-nums">
            {format(parseIsoDate(next.dueDate), 'd')}
          </span>
        </div>
      )}
      <div>
        <p className="m-0 text-body font-semibold">{title(next)}</p>
        <p className="m-0 mt-0.5 text-label text-ink-soft">{detail(next)}</p>
      </div>
    </div>
  )
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

function title(next: NextSessionInfo): string {
  switch (next.status) {
    case 'none':
      return 'Take your first measurements'
    case 'scheduled':
      return `Next session in ${plural(next.daysLeft, 'day')}`
    case 'due':
      return next.overdueDays === 0
        ? 'Measurements are due today'
        : `Measurements are ${plural(next.overdueDays, 'day')} overdue`
  }
}

function detail(next: NextSessionInfo): string {
  return next.status === 'none'
    ? 'After that, every 2 weeks.'
    : `Every 2 weeks · due ${formatDate(next.dueDate)}`
}
