import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { IsoDate } from '../../../shared/dates/iso-date'
import type { WeekSummary } from './types'

export type ChartRange = '4w' | '12w' | 'all'

export const CHART_RANGES: readonly { value: ChartRange; label: string }[] = [
  { value: '4w', label: '4 weeks' },
  { value: '12w', label: '12 weeks' },
  { value: 'all', label: 'All' },
]

const WEEKS_IN_RANGE: Record<Exclude<ChartRange, 'all'>, number> = { '4w': 4, '12w': 12 }

/** Thursday: the middle of a Monday-to-Sunday week, where its average is drawn. */
const MID_WEEK_OFFSET_DAYS = 3

export type ChartPoint = {
  /** Days since the first day shown. A number, so gaps take real space on the axis. */
  day: number
  date: IsoDate
  dailyKg: number | null
  weeklyAverageKg: number | null
}

/** The most recent weeks for a range. `weeks` comes newest first, as from `summarizeWeeks`. */
export function weeksInRange(weeks: readonly WeekSummary[], range: ChartRange): WeekSummary[] {
  return range === 'all' ? [...weeks] : weeks.slice(0, WEEKS_IN_RANGE[range])
}

/**
 * Points for the chart, oldest first: one per logged day, plus each week's
 * average placed mid-week. A day that has both shares one point.
 */
export function buildChartPoints(weeks: readonly WeekSummary[]): ChartPoint[] {
  if (weeks.length === 0) return []
  const oldestFirst = [...weeks].reverse()
  const origin = parseISO(oldestFirst[0].weekStart)
  const byDate = new Map<IsoDate, ChartPoint>()

  function pointAt(date: IsoDate): ChartPoint {
    const existing = byDate.get(date)
    if (existing) return existing
    const created: ChartPoint = {
      day: differenceInCalendarDays(parseISO(date), origin),
      date,
      dailyKg: null,
      weeklyAverageKg: null,
    }
    byDate.set(date, created)
    return created
  }

  for (const week of oldestFirst) {
    for (const entry of week.entries) pointAt(entry.date).dailyKg = entry.weightKg
    if (week.averageKg !== null) {
      const midWeek = format(addDays(parseISO(week.weekStart), MID_WEEK_OFFSET_DAYS), 'yyyy-MM-dd')
      pointAt(midWeek).weeklyAverageKg = week.averageKg
    }
  }

  return [...byDate.values()].sort((a, b) => a.day - b.day)
}

/** The calendar date `day` days after the first week shown, for axis labels. */
export function dateForChartDay(firstWeekStart: IsoDate, day: number): IsoDate {
  return format(addDays(parseISO(firstWeekStart), day), 'yyyy-MM-dd')
}
