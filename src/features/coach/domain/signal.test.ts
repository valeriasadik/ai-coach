import { describe, expect, it } from 'vitest'
import { derivative, smooth } from './signal'

describe('smooth', () => {
  it('leaves a flat signal alone', () => {
    expect(smooth([2, 2, 2, 2, 2], 3)).toEqual([2, 2, 2, 2, 2])
  })

  it('flattens a single spike without moving the rest much', () => {
    const spiky = [1, 1, 9, 1, 1]
    const result = smooth(spiky, 3)

    expect(result[2]).toBeLessThan(9)
    expect(result[2]).toBeGreaterThan(1)
  })

  it('returns the same number of samples it was given', () => {
    expect(smooth([1, 2, 3, 4, 5, 6, 7], 5)).toHaveLength(7)
  })

  it('keeps the shape of a slope', () => {
    const result = smooth([0, 1, 2, 3, 4], 3)

    for (let i = 1; i < result.length; i++) {
      expect(result[i]).toBeGreaterThan(result[i - 1])
    }
  })

  it('handles an empty signal', () => {
    expect(smooth([], 3)).toEqual([])
  })
})

describe('derivative', () => {
  it('is zero for a flat signal', () => {
    const d = derivative([5, 5, 5, 5], [0, 1, 2, 3])
    expect(d.every((v) => v === 0)).toBe(true)
  })

  it('finds the slope of a straight line', () => {
    // Rising 2 units per second.
    const d = derivative([0, 2, 4, 6], [0, 1, 2, 3])
    expect(d[1]).toBeCloseTo(2)
    expect(d[2]).toBeCloseTo(2)
  })

  it('is negative when the signal falls', () => {
    const d = derivative([10, 8, 6], [0, 1, 2])
    expect(d[1]).toBeCloseTo(-2)
  })

  it('does not divide by zero on repeated timestamps', () => {
    const d = derivative([1, 2], [3, 3])
    expect(d.every(Number.isFinite)).toBe(true)
  })
})
