import { addDays, startOfWeek } from 'date-fns'
import { parseIsoDate, toIsoDate, type IsoDate } from '../../../shared/dates/iso-date'
import { DAYS_PER_WEEK } from './constants'

/** Weeks start on Monday (ISO 8601), as decided in the spec. */
const MONDAY = 1

/** The Monday of the week that contains `date`. A Sunday belongs to the week before. */
export function weekStartOf(date: IsoDate): IsoDate {
  return toIsoDate(startOfWeek(parseIsoDate(date), { weekStartsOn: MONDAY }))
}

/**
 * The seven calendar days of the week starting on `weekStart`.
 *
 * Counted in calendar days, not in 24-hour steps, so the week that contains a
 * daylight-saving change still has seven distinct dates.
 */
export function weekDays(weekStart: IsoDate): IsoDate[] {
  const monday = parseIsoDate(weekStart)
  return Array.from({ length: DAYS_PER_WEEK }, (_, offset) => toIsoDate(addDays(monday, offset)))
}
