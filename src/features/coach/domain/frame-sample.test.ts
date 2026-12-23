import { describe, expect, it } from 'vitest'
import { toFrameSample } from './frame-sample'
import { LANDMARK, type LegSide } from './landmarks'
import type { FramePoint, Point3D } from './types'

const POINTS_IN_A_POSE = 33
/** Portrait, like a phone clip: fractions of x and y are worth different pixels. */
const SIZE = { width: 500, height: 1000 }

const LEFT: LegSide = {
  hip: LANDMARK.LEFT_HIP,
  knee: LANDMARK.LEFT_KNEE,
  ankle: LANDMARK.LEFT_ANKLE,
  confidence: 0.9,
}
const RIGHT: LegSide = {
  hip: LANDMARK.RIGHT_HIP,
  knee: LANDMARK.RIGHT_KNEE,
  ankle: LANDMARK.RIGHT_ANKLE,
  confidence: 0.8,
}

function screenPoints(): FramePoint[] {
  const points = Array.from({ length: POINTS_IN_A_POSE }, () => ({ x: 0, y: 0, visibility: 1 }))
  // Left: the shoulder is 100 px ahead of the hip and 100 px above it, so 45°.
  points[LANDMARK.LEFT_SHOULDER] = { x: 0.6, y: 0.5, visibility: 1 }
  points[LANDMARK.LEFT_HIP] = { x: 0.4, y: 0.6, visibility: 1 }
  points[LANDMARK.LEFT_KNEE] = { x: 0.5, y: 0.7, visibility: 1 }
  // Right: the shoulder is straight above the hip, so 0°.
  points[LANDMARK.RIGHT_SHOULDER] = { x: 0.3, y: 0.2, visibility: 1 }
  points[LANDMARK.RIGHT_HIP] = { x: 0.3, y: 0.55, visibility: 1 }
  points[LANDMARK.RIGHT_KNEE] = { x: 0.3, y: 0.75, visibility: 1 }
  return points
}

function worldPoints(): Point3D[] {
  const world = Array.from({ length: POINTS_IN_A_POSE }, () => ({ x: 0, y: 0, z: 0 }))
  // Left leg: thigh along x, shin along y, so the knee is at 90°.
  world[LANDMARK.LEFT_HIP] = { x: 0.4, y: 0, z: 0 }
  world[LANDMARK.LEFT_ANKLE] = { x: 0, y: 0.4, z: 0 }
  // Right leg: straight, so the knee is at 180°.
  world[LANDMARK.RIGHT_HIP] = { x: 0, y: -0.4, z: 0 }
  world[LANDMARK.RIGHT_ANKLE] = { x: 0, y: 0.4, z: 0 }
  return world
}

function sampleOf(side: LegSide) {
  return toFrameSample({ t: 1.5, points: screenPoints(), world: worldPoints(), size: SIZE, side })
}

describe('toFrameSample', () => {
  it('reads hip and knee height from the screen, on the leg it is given', () => {
    expect(sampleOf(LEFT)).toMatchObject({ t: 1.5, hipY: 0.6, kneeY: 0.7, confidence: 0.9 })
    expect(sampleOf(RIGHT)).toMatchObject({ t: 1.5, hipY: 0.55, kneeY: 0.75, confidence: 0.8 })
  })

  it('measures the knee in world space', () => {
    expect(sampleOf(LEFT).kneeAngle).toBeCloseTo(90)
    expect(sampleOf(RIGHT).kneeAngle).toBeCloseTo(180)
  })

  it('measures the trunk in pixels, with the shoulder of the same side', () => {
    expect(sampleOf(LEFT).trunkLean).toBeCloseTo(45)
    expect(sampleOf(RIGHT).trunkLean).toBeCloseTo(0)
  })
})
