import { describe, expect, it } from 'vitest'
import { formatLoad, loadSchema, type Load } from './load'

describe('formatLoad', () => {
  it.each<[Load, string]>([
    [{ value: 60, unit: 'kg' }, '60 kg'],
    [{ value: 36.25, unit: 'kg' }, '36.25 kg'],
    [{ value: 32.5, unit: 'lb' }, '32.5 lb'],
    [{ value: 1, unit: 'plates' }, '1 plate'],
    [{ value: 3, unit: 'plates', extraKg: 2.3 }, '3 plates + 2.3 kg'],
  ])('writes %j as %s', (load, text) => {
    expect(formatLoad(load)).toBe(text)
  })
})

describe('loadSchema', () => {
  it.each([
    [{ value: -1, unit: 'kg' }, 'must be 0–500'],
    [{ value: 501, unit: 'kg' }, 'must be 0–500'],
    [{ value: 10.125, unit: 'kg' }, 'has more than 2 decimals'],
    [{ value: 10, unit: 'stone' }, 'must be one of: kg, lb, plates'],
    [{ value: 10, unit: 'kg', reps: 8 }, 'has an unknown field "reps"'],
  ])('rejects %j', (load, message) => {
    const result = loadSchema.safeParse(load)
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([message])
  })

  it('accepts body weight only, as zero', () => {
    expect(loadSchema.safeParse({ value: 0, unit: 'kg' }).success).toBe(true)
  })
})
