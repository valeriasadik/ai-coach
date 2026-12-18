import { describe, expect, it } from 'vitest'
import { todayIso, weekDays, weekStartOf } from './dates'

// These tests run in Europe/Madrid (set in vitest.config.ts), so the
// daylight-saving cases below are real changes, not hypothetical ones.

describe('todayIso', () => {
  it('returns the local calendar date', () => {
    expect(todayIso(new Date(2026, 11, 18, 9, 0))).toBe('2026-12-18')
  })

  it('stays on the local day just after midnight, when UTC is still on the day before', () => {
    const halfPastMidnight = new Date(2026, 11, 19, 0, 30)
    expect(halfPastMidnight.toISOString().slice(0, 10)).toBe('2026-12-18')
    expect(todayIso(halfPastMidnight)).toBe('2026-12-19')
  })
})

describe('weekStartOf', () => {
  it('returns the same date for a Monday', () => {
    expect(weekStartOf('2026-12-14')).toBe('2026-12-14')
  })

  it('returns the Monday for a day in the middle of the week', () => {
    expect(weekStartOf('2026-12-18')).toBe('2026-12-14')
  })

  it('puts a Sunday in the week that started the previous Monday (criterion 13)', () => {
    expect(weekStartOf('2026-12-20')).toBe('2026-12-14')
    expect(weekStartOf('2026-12-21')).toBe('2026-12-21')
  })

  it('crosses a month and a year boundary', () => {
    expect(weekStartOf('2027-01-01')).toBe('2026-12-28')
  })

  it('handles the Sundays when clocks change', () => {
    expect(weekStartOf('2026-03-29')).toBe('2026-03-23')
    expect(weekStartOf('2026-10-25')).toBe('2026-10-19')
  })
})

describe('weekDays', () => {
  it('returns Monday to Sunday', () => {
    expect(weekDays('2026-12-14')).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ])
  })

  it('still has seven distinct days in the week the clocks go back', () => {
    const days = weekDays('2026-10-19')
    expect(days).toHaveLength(7)
    expect(new Set(days).size).toBe(7)
    expect(days.at(-1)).toBe('2026-10-25')
  })

  it('still has seven distinct days in the week the clocks go forward', () => {
    const days = weekDays('2026-03-23')
    expect(days).toHaveLength(7)
    expect(new Set(days).size).toBe(7)
    expect(days.at(-1)).toBe('2026-03-29')
  })
})
