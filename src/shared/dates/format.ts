import { format } from 'date-fns'
import { parseIsoDate, type IsoDate } from './iso-date'

// date-fns rather than `Intl` for dates: its month names do not change between
// browser versions (en-GB `Intl` has switched between "Sep" and "Sept").

/** "18 Dec 2026" */
export function formatDate(date: IsoDate): string {
  return format(parseIsoDate(date), 'd MMM yyyy')
}

/** "Fri 18 Dec" */
export function formatShortDate(date: IsoDate): string {
  return format(parseIsoDate(date), 'EEE d MMM')
}
