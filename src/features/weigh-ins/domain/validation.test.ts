import { describe, expect, it } from 'vitest'
import { isIsoDate } from './dates'
import { createWeighInSchema, findPlausibilityWarning } from './validation'
import type { WeighIn } from './types'

const TODAY = '2026-12-18'
const schema = createWeighInSchema(TODAY)

function errorsOf(input: { date: string; weight: string }): string[] {
  const result = schema.safeParse(input)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('createWeighInSchema', () => {
  it('turns valid input into a weigh-in', () => {
    expect(schema.parse({ date: '2026-12-18', weight: '79,5' })).toEqual({
      date: '2026-12-18',
      weightKg: 79.5,
    })
  })

  it('accepts the exact limits', () => {
    expect(schema.safeParse({ date: TODAY, weight: '20' }).success).toBe(true)
    expect(schema.safeParse({ date: TODAY, weight: '400' }).success).toBe(true)
  })

  it('rejects weights outside the limits (criterion 7)', () => {
    expect(errorsOf({ date: TODAY, weight: '19.9' })).toEqual([
      'Enter a weight between 20 and 400 kg.',
    ])
    expect(errorsOf({ date: TODAY, weight: '400.1' })).toEqual([
      'Enter a weight between 20 and 400 kg.',
    ])
  })

  it('rejects empty and non-numeric weights', () => {
    expect(errorsOf({ date: TODAY, weight: '' })).toEqual(['Enter your weight.'])
    expect(errorsOf({ date: TODAY, weight: 'abc' })).toEqual(['Enter a number, for example 79.5.'])
  })

  it('rejects more than two decimals', () => {
    expect(errorsOf({ date: TODAY, weight: '79.555' })).toEqual(['Use at most 2 decimals.'])
  })

  it('rejects a future date (criterion 10)', () => {
    expect(errorsOf({ date: '2026-12-19', weight: '79' })).toEqual([
      'The date cannot be in the future.',
    ])
  })

  it('rejects dates that do not exist', () => {
    expect(errorsOf({ date: '2026-02-30', weight: '79' })).toEqual(['Enter a valid date.'])
    expect(errorsOf({ date: '', weight: '79' })).toEqual(['Enter a valid date.'])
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

describe('findPlausibilityWarning (criterion 8)', () => {
  const entries: WeighIn[] = [
    { date: '2026-12-10', weightKg: 80.0 },
    { date: '2026-12-14', weightKg: 79.0 },
  ]

  it('returns null when there is nothing to compare with', () => {
    expect(findPlausibilityWarning([], { date: TODAY, weightKg: 150 })).toBeNull()
  })

  it('warns when the jump from the nearest logged day is above 2 kg', () => {
    expect(findPlausibilityWarning(entries, { date: '2026-12-15', weightKg: 82.5 })).toEqual({
      nearest: { date: '2026-12-14', weightKg: 79.0 },
      differenceKg: 3.5,
    })
  })

  it('reports drops as negative differences', () => {
    expect(
      findPlausibilityWarning(entries, { date: '2026-12-15', weightKg: 76.5 })?.differenceKg,
    ).toBe(-2.5)
  })

  it('does not warn at exactly 2 kg, even when floating point says 2.0000000000000036', () => {
    expect(32.02 - 30.02).toBeGreaterThan(2)
    const close = [{ date: '2026-12-14', weightKg: 30.02 }]
    expect(findPlausibilityWarning(close, { date: '2026-12-15', weightKg: 32.02 })).toBeNull()
  })

  it('compares with the nearest day in either direction', () => {
    const warning = findPlausibilityWarning(entries, { date: '2026-12-11', weightKg: 83 })
    expect(warning?.nearest.date).toBe('2026-12-10')
  })

  it('breaks a tie in favour of the earlier day', () => {
    const warning = findPlausibilityWarning(entries, { date: '2026-12-12', weightKg: 90 })
    expect(warning?.nearest.date).toBe('2026-12-10')
  })

  it('ignores the entry it is about to replace', () => {
    const sameDay = [{ date: '2026-12-15', weightKg: 79.0 }]
    expect(findPlausibilityWarning(sameDay, { date: '2026-12-15', weightKg: 90 })).toBeNull()
  })

  it('ignores the entry being edited, even when its date changes', () => {
    const editing = [{ date: '2026-12-14', weightKg: 79.0 }]
    expect(
      findPlausibilityWarning(
        editing,
        { date: '2026-12-15', weightKg: 90 },
        { ignoreDate: '2026-12-14' },
      ),
    ).toBeNull()
  })
})
