import { describe, expect, it } from 'vitest'
import type { Landmark } from '@mediapipe/tasks-vision'
import { angle } from './geometry'

/** A landmark with only the fields the geometry actually reads. */
function point(x: number, y: number, z = 0): Landmark {
  return { x, y, z, visibility: 1, presence: 1 } as Landmark
}

describe('angle', () => {
  it('measures a right angle', () => {
    // a is straight above b, c is straight to the right of b.
    const a = point(0, 1)
    const b = point(0, 0)
    const c = point(1, 0)

    expect(angle(a, b, c)).toBeCloseTo(90)
  })

  it('measures a straight leg as 180 degrees', () => {
    // hip, knee and ankle in one vertical line: standing up.
    const hip = point(0, 2)
    const knee = point(0, 1)
    const ankle = point(0, 0)

    expect(angle(hip, knee, ankle)).toBeCloseTo(180)
  })

  it('measures a fully folded joint as 0 degrees', () => {
    const a = point(0, 1)
    const b = point(0, 0)
    const c = point(0, 1)

    expect(angle(a, b, c)).toBeCloseTo(0)
  })

  it('works in three dimensions, not just on screen', () => {
    const a = point(0, 0, 1)
    const b = point(0, 0, 0)
    const c = point(1, 0, 0)

    expect(angle(a, b, c)).toBeCloseTo(90)
  })

  it('does not care where the body is in space', () => {
    const here = angle(point(0, 1), point(0, 0), point(1, 0))
    const overThere = angle(point(50, 71), point(50, 70), point(51, 70))

    expect(here).toBeCloseTo(overThere)
  })

  it('survives floating point, rather than returning NaN', () => {
    // Points this close make the cosine drift just past 1, and an unclamped
    // Math.acos then returns NaN.
    const a = point(0, 1e-8)
    const b = point(0, 0)
    const c = point(0, 2e-8)

    expect(Number.isNaN(angle(a, b, c))).toBe(false)
  })

  it('returns NaN when two points sit on top of each other', () => {
    // There is no angle to measure, and NaN is more honest than 0.
    const b = point(1, 1)

    expect(Number.isNaN(angle(b, b, point(2, 2)))).toBe(true)
  })
})
