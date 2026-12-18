import { addDays, format } from 'date-fns'
import { parseIsoDate, type IsoDate } from '../../../shared/dates/iso-date'
import { formatSignedWithUnit, formatWithUnit } from '../../../shared/numbers/format'

export function formatKg(value: number): string {
  return formatWithUnit(value, 'kg')
}

/** Week-on-week change with its sign; no sign when it rounds to 0.0. */
export function formatChange(value: number): string {
  return formatSignedWithUnit(value, 'kg')
}

/** "14–20 Dec 2026", "30 Nov – 6 Dec 2026" or "28 Dec 2026 – 3 Jan 2027". */
export function formatWeekRange(weekStart: IsoDate): string {
  const start = parseIsoDate(weekStart)
  const end = addDays(start, 6)

  if (start.getFullYear() !== end.getFullYear()) {
    return `${format(start, 'd MMM yyyy')} – ${format(end, 'd MMM yyyy')}`
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${format(start, 'd MMM')} – ${format(end, 'd MMM yyyy')}`
  }
  return `${format(start, 'd')}–${format(end, 'd MMM yyyy')}`
}
