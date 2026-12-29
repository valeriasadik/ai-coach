import { describe, expect, it } from 'vitest'
import { roundTicks } from './round-ticks'

describe('roundTicks', () => {
  it.each([
    [
      [40, 55],
      [35, 40, 45, 50, 55, 60],
    ],
    [
      [46, 60],
      [45, 50, 55, 60, 65],
    ],
    [
      [7, 9.5],
      [6, 7, 8, 9, 10],
    ],
    [
      [20, 100],
      [0, 20, 40, 60, 80, 100, 120],
    ],
    [
      [40, 40],
      [39, 40, 41],
    ],
    [
      [0, 3],
      [0, 1, 2, 3, 4],
    ],
  ])('for %j gives %j', (values, ticks) => {
    expect(roundTicks(values)).toEqual(ticks)
  })
})
