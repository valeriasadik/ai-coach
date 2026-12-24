import { describe, expect, it } from 'vitest'
import type { Point3D } from './types'
import { angle, shinLeanDegrees, thighAngleDegrees, trunkLeanDegrees } from './geometry'

/** A landmark with only the fields the geometry actually reads. */
function point(x: number, y: number, z = 0): Point3D {
  return { x, y, z, visibility: 1, presence: 1 } as Point3D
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

describe('trunkLeanDegrees', () => {
  const W = 478
  const H = 850

  it('calls a perfectly upright trunk zero', () => {
    expect(trunkLeanDegrees({ x: 0.5, y: 0.3 }, { x: 0.5, y: 0.5 }, W, H)).toBeCloseTo(0)
  })

  it('grows as the trunk tips forward', () => {
    const little = trunkLeanDegrees({ x: 0.52, y: 0.3 }, { x: 0.5, y: 0.5 }, W, H)
    const lots = trunkLeanDegrees({ x: 0.62, y: 0.3 }, { x: 0.5, y: 0.5 }, W, H)

    expect(lots).toBeGreaterThan(little)
    expect(little).toBeGreaterThan(0)
  })

  it('does not care which way the lean goes', () => {
    const forward = trunkLeanDegrees({ x: 0.6, y: 0.3 }, { x: 0.5, y: 0.5 }, W, H)
    const backward = trunkLeanDegrees({ x: 0.4, y: 0.3 }, { x: 0.5, y: 0.5 }, W, H)

    expect(forward).toBeCloseTo(backward)
  })

  it('scales the axes, because a frame is not square', () => {
    // The same landmarks on a portrait clip and on a square one are not the
    // same angle. Skipping the scaling is the 89.2 vs 61.9 degree mistake
    // again, in a different place.
    const portrait = trunkLeanDegrees({ x: 0.6, y: 0.3 }, { x: 0.5, y: 0.5 }, 478, 850)
    const square = trunkLeanDegrees({ x: 0.6, y: 0.3 }, { x: 0.5, y: 0.5 }, 600, 600)

    expect(portrait).not.toBeCloseTo(square)
  })

  it('returns NaN when the two points sit on top of each other', () => {
    expect(Number.isNaN(trunkLeanDegrees({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, W, H))).toBe(true)
  })

  it('returns NaN rather than a number when the frame size is unknown', () => {
    expect(Number.isNaN(trunkLeanDegrees({ x: 0.5, y: 0.3 }, { x: 0.5, y: 0.5 }, 0, 0))).toBe(true)
  })
})

describe('thighAngleDegrees', () => {
  const W = 500
  const H = 1000
  const hip = { x: 0.4, y: 0.6 }

  it('is 0 with the hip level with the knee, and 90 standing straight', () => {
    expect(thighAngleDegrees(hip, { x: 0.6, y: 0.6 }, W, H)).toBeCloseTo(0)
    expect(thighAngleDegrees(hip, { x: 0.4, y: 0.8 }, W, H)).toBeCloseTo(90)
  })

  it('is negative with the hip below the knee', () => {
    expect(thighAngleDegrees(hip, { x: 0.6, y: 0.5 }, W, H)).toBeCloseTo(-45)
  })

  it('is the same facing left or right', () => {
    const right = thighAngleDegrees(hip, { x: 0.6, y: 0.65 }, W, H)
    const left = thighAngleDegrees(hip, { x: 0.2, y: 0.65 }, W, H)

    expect(left).toBeCloseTo(right)
  })

  it('is NaN when there is nothing to measure', () => {
    expect(thighAngleDegrees(hip, hip, W, H)).toBeNaN()
    expect(thighAngleDegrees(hip, { x: 0.6, y: 0.6 }, 0, 0)).toBeNaN()
  })
})

describe('shinLeanDegrees', () => {
  const W = 500
  const H = 1000
  const ankle = { x: 0.5, y: 0.8 }
  // The knee is 100 px above the ankle and 100 px to its right.
  const knee = { x: 0.7, y: 0.7 }
  const hipBehind = { x: 0.4, y: 0.6 }
  const hipInFront = { x: 0.9, y: 0.6 }

  it('is 0 with the knee straight above the ankle', () => {
    expect(shinLeanDegrees(hipBehind, { x: 0.5, y: 0.7 }, ankle, W, H)).toBeCloseTo(0)
  })

  it('is positive with the knee ahead of the ankle, facing either way', () => {
    const mirror = (p: { x: number; y: number }) => ({ x: 1 - p.x, y: p.y })

    expect(shinLeanDegrees(hipBehind, knee, ankle, W, H)).toBeCloseTo(45)
    expect(shinLeanDegrees(mirror(hipBehind), mirror(knee), mirror(ankle), W, H)).toBeCloseTo(45)
  })

  it('is negative with the knee behind the ankle', () => {
    expect(shinLeanDegrees(hipInFront, knee, ankle, W, H)).toBeCloseTo(-45)
  })

  it('is NaN when there is nothing to measure', () => {
    expect(shinLeanDegrees(hipBehind, ankle, ankle, W, H)).toBeNaN()
    expect(shinLeanDegrees(hipBehind, knee, ankle, 0, 0)).toBeNaN()
  })
})
