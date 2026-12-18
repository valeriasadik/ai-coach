import { describe, expect, it } from 'vitest'
import { formatChange, formatDate, formatKg, formatShortDate, formatWeekRange } from './format'

describe('formatKg', () => {
  it('shows one decimal and the unit', () => {
    expect(formatKg(79.4)).toBe('79.4 kg')
    expect(formatKg(80)).toBe('80.0 kg')
    expect(formatKg(79.525)).toBe('79.5 kg')
  })
})

describe('formatChange', () => {
  it('shows the sign of a gain and a loss', () => {
    expect(formatChange(0.3)).toBe('+0.3 kg')
    expect(formatChange(-0.6)).toBe('-0.6 kg')
  })

  it('shows no sign when the change rounds to zero', () => {
    expect(formatChange(0)).toBe('0.0 kg')
    expect(formatChange(0.04)).toBe('0.0 kg')
    expect(formatChange(-0.04)).toBe('0.0 kg')
  })

  it('uses a plain hyphen, so the text stays searchable and copyable', () => {
    expect(formatChange(-1.25)).toBe('-1.3 kg')
  })
})

describe('dates', () => {
  it('formats a full date as 18 Dec 2026', () => {
    expect(formatDate('2026-12-18')).toBe('18 Dec 2026')
    expect(formatDate('2026-09-03')).toBe('3 Sep 2026')
  })

  it('formats a short day label', () => {
    expect(formatShortDate('2026-12-18')).toBe('Fri 18 Dec')
  })

  it('formats a week range within one month, across months and across years', () => {
    expect(formatWeekRange('2026-12-14')).toBe('14–20 Dec 2026')
    expect(formatWeekRange('2026-11-30')).toBe('30 Nov – 6 Dec 2026')
    expect(formatWeekRange('2026-12-28')).toBe('28 Dec 2026 – 3 Jan 2027')
  })
})
