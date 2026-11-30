import { describe, expect, it } from 'vitest'
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { LANDMARK, nearSide } from './landmarks'

/**
 * Builds the 33 points MediaPipe returns, with the visibility we want on the
 * leg joints and a default everywhere else.
 */
function pose(visibility: Partial<Record<number, number>>): NormalizedLandmark[] {
  return Array.from({ length: 33 }, (_, i) => ({
    x: 0,
    y: 0,
    z: 0,
    visibility: visibility[i] ?? 0.5,
    presence: 1,
  })) as NormalizedLandmark[]
}

const LEFT_LEG = [LANDMARK.LEFT_HIP, LANDMARK.LEFT_KNEE, LANDMARK.LEFT_ANKLE]
const RIGHT_LEG = [LANDMARK.RIGHT_HIP, LANDMARK.RIGHT_KNEE, LANDMARK.RIGHT_ANKLE]

function legVisibility(indices: number[], value: number) {
  return Object.fromEntries(indices.map((i) => [i, value]))
}

describe('nearSide', () => {
  it('picks the right leg when the camera is on the right', () => {
    // Real numbers from the test footage: far leg 0.48, near leg 0.93.
    const points = pose({
      ...legVisibility(LEFT_LEG, 0.48),
      ...legVisibility(RIGHT_LEG, 0.93),
    })

    const side = nearSide(points)

    expect(side.knee).toBe(LANDMARK.RIGHT_KNEE)
    expect(side.hip).toBe(LANDMARK.RIGHT_HIP)
    expect(side.ankle).toBe(LANDMARK.RIGHT_ANKLE)
  })

  it('picks the left leg when the camera is on the left', () => {
    const points = pose({
      ...legVisibility(LEFT_LEG, 0.93),
      ...legVisibility(RIGHT_LEG, 0.48),
    })

    expect(nearSide(points).knee).toBe(LANDMARK.LEFT_KNEE)
  })

  it('reports the confidence of the leg it chose, not the other one', () => {
    const points = pose({
      ...legVisibility(LEFT_LEG, 0.2),
      ...legVisibility(RIGHT_LEG, 0.9),
    })

    expect(nearSide(points).confidence).toBeCloseTo(0.9)
  })

  it('averages the three joints rather than trusting one', () => {
    // A knee that is briefly well seen does not rescue a leg that is not.
    const points = pose({
      [LANDMARK.LEFT_HIP]: 0.1,
      [LANDMARK.LEFT_KNEE]: 0.99,
      [LANDMARK.LEFT_ANKLE]: 0.1,
      ...legVisibility(RIGHT_LEG, 0.7),
    })

    expect(nearSide(points).knee).toBe(LANDMARK.RIGHT_KNEE)
  })

  it('is unaffected by mirroring, which is the whole point', () => {
    // A front-camera video is mirrored, so the leg MediaPipe calls "left" is
    // physically the right one. Choosing by confidence rather than by name
    // means we still measure the leg nearest the lens.
    const asRecorded = pose({
      ...legVisibility(LEFT_LEG, 0.48),
      ...legVisibility(RIGHT_LEG, 0.93),
    })
    const mirrored = pose({
      ...legVisibility(LEFT_LEG, 0.93),
      ...legVisibility(RIGHT_LEG, 0.48),
    })

    // Different indices, but in both cases it is the leg with 0.93.
    expect(nearSide(asRecorded).confidence).toBeCloseTo(0.93)
    expect(nearSide(mirrored).confidence).toBeCloseTo(0.93)
    expect(nearSide(asRecorded).knee).not.toBe(nearSide(mirrored).knee)
  })

  it('still returns a usable side when both legs are badly seen', () => {
    // Refusing the frame is a decision for the caller, not for this function.
    const points = pose({
      ...legVisibility(LEFT_LEG, 0.1),
      ...legVisibility(RIGHT_LEG, 0.2),
    })

    const side = nearSide(points)

    expect(side.knee).toBe(LANDMARK.RIGHT_KNEE)
    expect(side.confidence).toBeLessThan(0.5)
  })
})
