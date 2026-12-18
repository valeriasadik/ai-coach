import { describe, expect, it } from 'vitest'
import { formatDate, formatShortDate } from './format'

describe('date formatting', () => {
  it('formats a full date as 18 Dec 2026', () => {
    expect(formatDate('2026-12-18')).toBe('18 Dec 2026')
    expect(formatDate('2026-09-03')).toBe('3 Sep 2026')
  })

  it('formats a short day label', () => {
    expect(formatShortDate('2026-12-18')).toBe('Fri 18 Dec')
  })
})
