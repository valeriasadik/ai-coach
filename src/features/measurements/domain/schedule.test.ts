import { describe, expect, it } from 'vitest'
import { nextSessionDue } from './schedule'

const session = (date: string) => ({ date, values: { hip: 100 } })

describe('nextSessionDue (criterion 11)', () => {
  it('asks for a first session when there is none', () => {
    expect(nextSessionDue([], '2026-12-18')).toEqual({ status: 'none' })
  })

  it('is scheduled 14 days after the latest session', () => {
    expect(nextSessionDue([session('2026-11-20'), session('2026-12-10')], '2026-12-18')).toEqual({
      status: 'scheduled',
      dueDate: '2026-12-24',
      daysLeft: 6,
    })
  })

  it('is due on the 14th day', () => {
    expect(nextSessionDue([session('2026-12-04')], '2026-12-18')).toEqual({
      status: 'due',
      dueDate: '2026-12-18',
      overdueDays: 0,
    })
  })

  it('counts overdue days after that', () => {
    expect(nextSessionDue([session('2026-11-30')], '2026-12-18')).toEqual({
      status: 'due',
      dueDate: '2026-12-14',
      overdueDays: 4,
    })
  })
})
