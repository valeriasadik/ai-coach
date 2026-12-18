import { describe, expect, it } from 'vitest'
import { isIsoDate, todayIso } from './iso-date'

// Runs in Europe/Madrid (set in vitest.config.ts).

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

describe('isIsoDate', () => {
  it.each(['2026-12-18', '2024-02-29'])('accepts %s', (date) => {
    expect(isIsoDate(date)).toBe(true)
  })

  it.each(['2026-02-29', '2026-13-01', '2026-12-1', '18/12/2026', ''])('rejects %j', (date) => {
    expect(isIsoDate(date)).toBe(false)
  })
})
