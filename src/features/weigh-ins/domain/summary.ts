import { addWeeks, format, parseISO } from 'date-fns'
import { MIN_DAYS_FOR_TREND } from './constants'
import { weekStartOf } from './dates'
import type { IsoDate } from '../../../shared/dates/iso-date'
import type { WeekSummary, WeighIn } from './types'

/**
 * Group weigh-ins into calendar weeks, newest first.
 *
 * Every week from the first entry's week to today's week is returned, empty
 * ones included. That is what lets the change be compared strictly with the
 * week immediately before: a gap is visible as a week with no entries and is
 * never jumped over to reach older data.
 */
export function summarizeWeeks(entries: readonly WeighIn[], today: IsoDate): WeekSummary[] {
  if (entries.length === 0) return []

  const byWeek = groupByWeek(entries)
  const weekStarts = consecutiveWeekStarts(earliestWeekStart(byWeek), weekStartOf(today))
  const currentWeek = weekStartOf(today)

  const oldestFirst: WeekSummary[] = []
  for (const weekStart of weekStarts) {
    const weekEntries = byWeek.get(weekStart) ?? []
    const averageKg = mean(weekEntries.map((item) => item.weightKg))
    const previous = oldestFirst.at(-1)

    oldestFirst.push({
      weekStart,
      entries: weekEntries,
      daysLogged: weekEntries.length,
      averageKg,
      changeKg: weeklyChange(previous, weekEntries.length, averageKg),
      isPartial: weekStart === currentWeek,
    })
  }

  return oldestFirst.reverse()
}

function groupByWeek(entries: readonly WeighIn[]): Map<IsoDate, WeighIn[]> {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  const byWeek = new Map<IsoDate, WeighIn[]>()
  for (const item of sorted) {
    const weekStart = weekStartOf(item.date)
    byWeek.set(weekStart, [...(byWeek.get(weekStart) ?? []), item])
  }
  return byWeek
}

function earliestWeekStart(byWeek: Map<IsoDate, WeighIn[]>): IsoDate {
  return [...byWeek.keys()].sort()[0]
}

/** Mondays from `first` to `last`, both included. Stepped in calendar weeks, so DST cannot skew them. */
function consecutiveWeekStarts(first: IsoDate, last: IsoDate): IsoDate[] {
  const end = last > first ? last : first
  const mondays: IsoDate[] = []
  for (let week = parseISO(first); format(week, 'yyyy-MM-dd') <= end; week = addWeeks(week, 1)) {
    mondays.push(format(week, 'yyyy-MM-dd'))
  }
  return mondays
}

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

/** Only between two adjacent weeks that both have enough days to be trusted. */
function weeklyChange(
  previous: WeekSummary | undefined,
  daysLogged: number,
  averageKg: number | null,
): number | null {
  if (!previous || previous.averageKg === null || averageKg === null) return null
  if (previous.daysLogged < MIN_DAYS_FOR_TREND || daysLogged < MIN_DAYS_FOR_TREND) return null
  return averageKg - previous.averageKg
}
