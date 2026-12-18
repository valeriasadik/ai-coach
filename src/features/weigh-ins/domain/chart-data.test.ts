import { describe, expect, it } from 'vitest'
import { buildChartPoints, dateForChartDay, weeksInRange } from './chart-data'
import { summarizeWeeks } from './summary'

const TODAY = '2026-12-18'

describe('weeksInRange', () => {
  const weeks = summarizeWeeks([{ date: '2026-09-01', weightKg: 80 }], TODAY)

  it('keeps the most recent 4 or 12 weeks, or all of them', () => {
    expect(weeks.length).toBeGreaterThan(12)
    expect(weeksInRange(weeks, '4w').map((week) => week.weekStart)).toEqual([
      '2026-12-14',
      '2026-12-07',
      '2026-11-30',
      '2026-11-23',
    ])
    expect(weeksInRange(weeks, '12w')).toHaveLength(12)
    expect(weeksInRange(weeks, 'all')).toHaveLength(weeks.length)
  })
})

describe('buildChartPoints', () => {
  it('returns nothing for no weeks', () => {
    expect(buildChartPoints([])).toEqual([])
  })

  it('has a point per logged day and the weekly average on Thursday', () => {
    const weeks = summarizeWeeks(
      [
        { date: '2026-12-07', weightKg: 80 },
        { date: '2026-12-08', weightKg: 79 },
        { date: '2026-12-14', weightKg: 78 },
      ],
      TODAY,
    )
    expect(buildChartPoints(weeks)).toEqual([
      { day: 0, date: '2026-12-07', dailyKg: 80, weeklyAverageKg: null },
      { day: 1, date: '2026-12-08', dailyKg: 79, weeklyAverageKg: null },
      { day: 3, date: '2026-12-10', dailyKg: null, weeklyAverageKg: 79.5 },
      { day: 7, date: '2026-12-14', dailyKg: 78, weeklyAverageKg: null },
      { day: 10, date: '2026-12-17', dailyKg: null, weeklyAverageKg: 78 },
    ])
  })

  it('merges a Thursday weigh-in with that week’s average', () => {
    const weeks = summarizeWeeks([{ date: '2026-12-17', weightKg: 79 }], TODAY)
    expect(buildChartPoints(weeks)).toEqual([
      { day: 3, date: '2026-12-17', dailyKg: 79, weeklyAverageKg: 79 },
    ])
  })

  it('draws no average for an empty week', () => {
    const weeks = summarizeWeeks(
      [
        { date: '2026-11-30', weightKg: 80 },
        { date: '2026-12-14', weightKg: 79 },
      ],
      TODAY,
    )
    const averages = buildChartPoints(weeks).filter((point) => point.weeklyAverageKg !== null)
    expect(averages.map((point) => point.date)).toEqual(['2026-12-03', '2026-12-17'])
  })
})

describe('dateForChartDay', () => {
  it('turns an axis position back into a date', () => {
    expect(dateForChartDay('2026-11-30', 15)).toBe('2026-12-15')
  })
})
