import { describe, expect, it } from 'vitest'
import { countDecimals, parseDecimalInput } from './decimal-input'

describe('parseDecimalInput', () => {
  it('reads a dot as the decimal separator', () => {
    expect(parseDecimalInput('79.5')).toBe(79.5)
  })

  it('reads a comma as the decimal separator (criterion 9)', () => {
    expect(parseDecimalInput('79,5')).toBe(79.5)
  })

  it('accepts whole numbers and surrounding spaces', () => {
    expect(parseDecimalInput('80')).toBe(80)
    expect(parseDecimalInput('  79.75 ')).toBe(79.75)
  })

  it.each([
    '',
    '   ',
    'abc',
    '79.5kg',
    '-79',
    '+79',
    '1e2',
    '79.',
    '.5',
    '79,5,0',
    '79.5.0',
    'Infinity',
  ])('returns null for %j', (raw) => {
    expect(parseDecimalInput(raw)).toBeNull()
  })
})

describe('countDecimals', () => {
  it.each([
    ['80', 0],
    ['79.5', 1],
    ['79,75', 2],
    ['79.755', 3],
  ])('counts the decimals typed in %j', (raw, expected) => {
    expect(countDecimals(raw)).toBe(expected)
  })
})
