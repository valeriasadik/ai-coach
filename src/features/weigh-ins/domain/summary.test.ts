import { describe, expect, it } from 'vitest'
import { summarizeWeeks } from './summary'
import type { WeighIn } from './types'

// 2026-12-14 is a Monday. "Today" sits in the week of 2026-12-14 unless a
// test says otherwise.
const TODAY = '2026-12-18'

function entry(date: string, weightKg: number): WeighIn {
  return { date, weightKg }
}

describe('summarizeWeeks', () => {
  it('returns no weeks when there are no entries', () => {
    expect(summarizeWeeks([], TODAY)).toEqual([])
  })

  it('averages only the logged days (criterion 1)', () => {
    const [week] = summarizeWeeks(
      [entry('2026-12-14', 80.0), entry('2026-12-16', 79.0), entry('2026-12-18', 81.0)],
      TODAY,
    )
    expect(week.daysLogged).toBe(3)
    expect(week.averageKg).toBeCloseTo(80.0)
  })

  it('does not divide by seven when only one day is logged (criterion 2)', () => {
    const [week] = summarizeWeeks([entry('2026-12-15', 79.0)], TODAY)
    expect(week.daysLogged).toBe(1)
    expect(week.averageKg).toBe(79.0)
  })

  it('computes the change against the previous week (criterion 3)', () => {
    const weeks = summarizeWeeks(
      [
        ...['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'].map((date) =>
          entry(date, 80.0),
        ),
        entry('2026-12-14', 79.2),
        entry('2026-12-15', 79.6),
        entry('2026-12-16', 79.4),
        entry('2026-12-17', 79.4),
      ],
      TODAY,
    )
    expect(weeks[0].averageKg).toBeCloseTo(79.4)
    expect(weeks[0].changeKg).toBeCloseTo(-0.6)
  })

  it('has no change when this week has fewer than 3 days (criterion 4)', () => {
    const weeks = summarizeWeeks(
      [
        entry('2026-12-07', 80),
        entry('2026-12-08', 80),
        entry('2026-12-09', 80),
        entry('2026-12-14', 79),
        entry('2026-12-15', 79),
      ],
      TODAY,
    )
    expect(weeks[0].changeKg).toBeNull()
  })

  it('has no change when the previous week has fewer than 3 days', () => {
    const weeks = summarizeWeeks(
      [
        entry('2026-12-07', 80),
        entry('2026-12-08', 80),
        entry('2026-12-14', 79),
        entry('2026-12-15', 79),
        entry('2026-12-16', 79),
      ],
      TODAY,
    )
    expect(weeks[0].changeKg).toBeNull()
  })

  it('does not skip an empty previous week to reach older data (criterion 5)', () => {
    const weeks = summarizeWeeks(
      [
        entry('2026-11-30', 80),
        entry('2026-12-01', 80),
        entry('2026-12-02', 80),
        entry('2026-12-14', 79),
        entry('2026-12-15', 79),
        entry('2026-12-16', 79),
      ],
      TODAY,
    )
    expect(weeks.map((week) => week.weekStart)).toEqual(['2026-12-14', '2026-12-07', '2026-11-30'])
    expect(weeks[1]).toMatchObject({ daysLogged: 0, averageKg: null, changeKg: null, entries: [] })
    expect(weeks[0].changeKg).toBeNull()
  })

  it('lists weeks newest first, up to the current week even if it has no entries', () => {
    const weeks = summarizeWeeks([entry('2026-12-01', 80)], TODAY)
    expect(weeks.map((week) => week.weekStart)).toEqual(['2026-12-14', '2026-12-07', '2026-11-30'])
    expect(weeks[0].daysLogged).toBe(0)
  })

  it('marks only the current week as partial', () => {
    const weeks = summarizeWeeks([entry('2026-12-07', 80), entry('2026-12-14', 79)], TODAY)
    expect(weeks.map((week) => week.isPartial)).toEqual([true, false])
  })

  it('sorts the entries of a week oldest first, whatever the input order', () => {
    const [week] = summarizeWeeks(
      [entry('2026-12-16', 79), entry('2026-12-14', 80), entry('2026-12-15', 81)],
      TODAY,
    )
    expect(week.entries.map((item) => item.date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
    ])
  })

  it('keeps a Sunday in its own week (criterion 13)', () => {
    const weeks = summarizeWeeks([entry('2026-12-13', 80)], TODAY)
    expect(weeks.map((week) => week.weekStart)).toEqual(['2026-12-14', '2026-12-07'])
    expect(weeks[1].daysLogged).toBe(1)
  })

  it('does not round the average', () => {
    const [week] = summarizeWeeks([entry('2026-12-14', 79.75), entry('2026-12-15', 79.3)], TODAY)
    expect(week.averageKg).toBeCloseTo(79.525, 10)
  })
})
