import { addDays, format, parseISO } from 'date-fns'
import type { IsoDate } from './types'

/**
 * English UI, with a full stop as decimal separator. date-fns rather than
 * `Intl` for dates: its month names do not change between browser versions
 * (en-GB `Intl` has switched between "Sep" and "Sept").
 */
const kilograms = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const signedKilograms = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
})

export function formatKg(value: number): string {
  return `${kilograms.format(value)} kg`
}

/**
 * Week-on-week change with its sign. A value that rounds to 0.0 gets no sign,
 * so the screen never shows "-0.0 kg".
 */
export function formatChange(value: number): string {
  return `${signedKilograms.format(value).replace('\u2212', '-')} kg`
}

export function formatDate(date: IsoDate): string {
  return format(parseISO(date), 'd MMM yyyy')
}

export function formatShortDate(date: IsoDate): string {
  return format(parseISO(date), 'EEE d MMM')
}

/** "14–20 Dec 2026", "30 Nov – 6 Dec 2026" or "28 Dec 2026 – 3 Jan 2027". */
export function formatWeekRange(weekStart: IsoDate): string {
  const start = parseISO(weekStart)
  const end = addDays(start, 6)

  if (start.getFullYear() !== end.getFullYear()) {
    return `${format(start, 'd MMM yyyy')} – ${format(end, 'd MMM yyyy')}`
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${format(start, 'd MMM')} – ${format(end, 'd MMM yyyy')}`
  }
  return `${format(start, 'd')}–${format(end, 'd MMM yyyy')}`
}
