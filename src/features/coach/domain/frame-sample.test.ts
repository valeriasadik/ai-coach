import { describe, expect, it } from 'vitest'
import { toFrameSample, toFrameSamples } from './frame-sample'
import { LANDMARK, LEFT_LEG, RIGHT_LEG, type Leg } from './landmarks'
import type { FramePoint, Point3D } from './types'

const POINTS_IN_A_POSE = 33
/** Portrait, like a phone clip: fractions of x and y are worth different pixels. */
const SIZE = { width: 500, height: 1000 }

const LEFT_SEEN = 0.9
const RIGHT_SEEN = 0.8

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
  for (const i of [LEFT_LEG.hip, LEFT_LEG.knee, LEFT_LEG.ankle]) points[i].visibility = LEFT_SEEN
  for (const i of [RIGHT_LEG.hip, RIGHT_LEG.knee, RIGHT_LEG.ankle])
    points[i].visibility = RIGHT_SEEN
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

function sampleOf(leg: Leg) {
  return toFrameSample({ t: 1.5, points: screenPoints(), world: worldPoints(), size: SIZE, leg })
}

describe('toFrameSample', () => {
  it('reads the hip height from the screen, on the leg it is given', () => {
    expect(sampleOf(LEFT_LEG)).toMatchObject({
      t: 1.5,
      hipY: 0.6,
      confidence: expect.closeTo(LEFT_SEEN),
    })
    expect(sampleOf(RIGHT_LEG)).toMatchObject({
      t: 1.5,
      hipY: 0.55,
      confidence: expect.closeTo(RIGHT_SEEN),
    })
  })

  it('measures the knee in world space', () => {
    expect(sampleOf(LEFT_LEG).kneeAngle).toBeCloseTo(90)
    expect(sampleOf(RIGHT_LEG).kneeAngle).toBeCloseTo(180)
  })

  it('measures the trunk in pixels, with the shoulder of the same side', () => {
    expect(sampleOf(LEFT_LEG).trunkLean).toBeCloseTo(45)
    expect(sampleOf(RIGHT_LEG).trunkLean).toBeCloseTo(0)
  })

  it('measures the shin in pixels', () => {
    const points = screenPoints()
    // The knee is 100 px above the ankle and 100 px ahead of it.
    points[LANDMARK.LEFT_ANKLE] = { x: 0.3, y: 0.8, visibility: 1 }
    const sample = toFrameSample({ t: 0, points, world: worldPoints(), size: SIZE, leg: LEFT_LEG })

    expect(sample.shinLean).toBeCloseTo(45)
  })

  it('measures the thigh in pixels', () => {
    // Left: the knee is 50 px ahead of the hip and 100 px below it.
    expect(sampleOf(LEFT_LEG).thighAngle).toBeCloseTo(63.43, 1)
    expect(sampleOf(RIGHT_LEG).thighAngle).toBeCloseTo(90)
  })
})

describe('ankleGap', () => {
  /** A left shin 200 px long, and the ankles 100 px apart from front to back. */
  function sampleWith(farVisibility: number, farY = 0.9) {
    const points = screenPoints()
    points[LANDMARK.LEFT_KNEE] = { x: 0.5, y: 0.7, visibility: 1 }
    points[LANDMARK.LEFT_ANKLE] = { x: 0.5, y: 0.9, visibility: 1 }
    points[LANDMARK.RIGHT_ANKLE] = { x: 0.7, y: farY, visibility: farVisibility }
    return toFrameSample({ t: 0, points, world: worldPoints(), size: SIZE, leg: LEFT_LEG })
  }

  it('is the distance between the ankles as a share of the shin', () => {
    expect(sampleWith(0.9).ankleGap).toBeCloseTo(0.5)
  })

  it('ignores the height: the far foot is always a little higher on screen', () => {
    expect(sampleWith(0.9, 0.85).ankleGap).toBeCloseTo(0.5)
  })

  it('is NaN when the far ankle was guessed', () => {
    expect(sampleWith(0.3).ankleGap).toBeNaN()
  })
})

describe('toFrameSamples', () => {
  it('measures one leg from start to end, even where the other is seen better', () => {
    const swapped = screenPoints()
    for (const i of [RIGHT_LEG.hip, RIGHT_LEG.knee, RIGHT_LEG.ankle]) swapped[i].visibility = 1
    const frames = [
      { t: 0, points: screenPoints() },
      { t: 0.1, points: swapped },
      { t: 0.2, points: screenPoints() },
      { t: 0.3, points: screenPoints() },
    ]

    const samples = toFrameSamples(
      frames,
      frames.map(() => worldPoints()),
      SIZE,
    )

    // 0.6 is the left hip; the right one is at 0.55.
    expect(samples.map((s) => s.hipY)).toEqual([0.6, 0.6, 0.6, 0.6])
    expect(samples.map((s) => s.t)).toEqual([0, 0.1, 0.2, 0.3])
  })
})
