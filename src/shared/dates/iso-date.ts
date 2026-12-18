import { format, isValid, parseISO } from 'date-fns'

/**
 * A calendar date in the user's own time zone, written `YYYY-MM-DD`.
 *
 * A plain string on purpose: a weigh-in or a measurement belongs to a day, not
 * to an instant, and a `Date` would carry a time and a time zone that can move
 * it to the day before or after.
 */
export type IsoDate = string

const ISO_DATE_FORMAT = 'yyyy-MM-dd'
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/**
 * Today's date in the user's time zone.
 *
 * Never `now.toISOString().slice(0, 10)`: that is the date in UTC, which in
 * Spain is yesterday for the first hour or two after midnight.
 */
export function todayIso(now: Date): IsoDate {
  return toIsoDate(now)
}

/** The local calendar date of a `Date`. */
export function toIsoDate(date: Date): IsoDate {
  return format(date, ISO_DATE_FORMAT)
}

/**
 * Local midnight of a date-only string. `new Date('2026-12-18')` would read it
 * as UTC midnight, which is the previous evening west of Greenwich.
 */
export function parseIsoDate(date: IsoDate): Date {
  return parseISO(date)
}

/**
 * True for a real calendar date written `YYYY-MM-DD`.
 *
 * The round trip through `format` rejects dates that do not exist, such as
 * 2026-02-29, which some parsers would quietly roll over to 1 March.
 */
export function isIsoDate(value: string): value is IsoDate {
  if (!ISO_DATE_PATTERN.test(value)) return false
  const parsed = parseIsoDate(value)
  return isValid(parsed) && toIsoDate(parsed) === value
}
