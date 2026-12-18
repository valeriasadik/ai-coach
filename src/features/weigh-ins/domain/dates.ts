import { addDays, format, parseISO, startOfWeek } from 'date-fns'
import { DAYS_PER_WEEK } from './constants'
import type { IsoDate } from './types'

const ISO_DATE_FORMAT = 'yyyy-MM-dd'

/** Weeks start on Monday (ISO 8601), as decided in the spec. */
const MONDAY = 1

/**
 * Today's date in the user's time zone.
 *
 * Never `now.toISOString().slice(0, 10)`: that is the date in UTC, which in
 * Spain is yesterday for the first hour or two after midnight.
 */
export function todayIso(now: Date): IsoDate {
  return format(now, ISO_DATE_FORMAT)
}

/**
 * `parseISO` reads a date-only string as local midnight. `new Date('2026-12-18')`
 * would read it as UTC midnight, which is the previous evening west of Greenwich.
 */
function toLocalDate(date: IsoDate): Date {
  return parseISO(date)
}

/** The Monday of the week that contains `date`. A Sunday belongs to the week before. */
export function weekStartOf(date: IsoDate): IsoDate {
  return format(startOfWeek(toLocalDate(date), { weekStartsOn: MONDAY }), ISO_DATE_FORMAT)
}

/**
 * The seven calendar days of the week starting on `weekStart`.
 *
 * Counted in calendar days, not in 24-hour steps, so the week that contains a
 * daylight-saving change still has seven distinct dates.
 */
export function weekDays(weekStart: IsoDate): IsoDate[] {
  const monday = toLocalDate(weekStart)
  return Array.from({ length: DAYS_PER_WEEK }, (_, offset) =>
    format(addDays(monday, offset), ISO_DATE_FORMAT),
  )
}
