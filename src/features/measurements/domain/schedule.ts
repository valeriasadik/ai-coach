import { addDays, differenceInCalendarDays } from 'date-fns'
import { parseIsoDate, toIsoDate, type IsoDate } from '../../../shared/dates/iso-date'
import { SESSION_INTERVAL_DAYS } from './constants'
import type { MeasurementSession } from './types'

export type NextSession =
  | { status: 'none' }
  | { status: 'scheduled'; dueDate: IsoDate; daysLeft: number }
  | { status: 'due'; dueDate: IsoDate; overdueDays: number }

/** When the next session is due: two weeks after the latest one. */
export function nextSessionDue(
  sessions: readonly MeasurementSession[],
  today: IsoDate,
): NextSession {
  if (sessions.length === 0) return { status: 'none' }

  const latest = sessions.reduce(
    (max, session) => (session.date > max ? session.date : max),
    sessions[0].date,
  )
  const dueDate = toIsoDate(addDays(parseIsoDate(latest), SESSION_INTERVAL_DAYS))
  const daysLeft = differenceInCalendarDays(parseIsoDate(dueDate), parseIsoDate(today))

  return daysLeft > 0
    ? { status: 'scheduled', dueDate, daysLeft }
    : { status: 'due', dueDate, overdueDays: Math.max(0, -daysLeft) } // max() also turns -0 into 0
}
