import { describe, expect, it } from 'vitest'
import type { FramePoint } from './types'
import { clipLeg, LANDMARK, LEFT_LEG, legVisibility, RIGHT_LEG } from './landmarks'

/** One frame where hip, knee and ankle of each leg are seen this well. */
function frame(left: number, right: number): { points: FramePoint[] } {
  const points = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0.5 }))
  for (const i of [LEFT_LEG.hip, LEFT_LEG.knee, LEFT_LEG.ankle]) points[i].visibility = left
  for (const i of [RIGHT_LEG.hip, RIGHT_LEG.knee, RIGHT_LEG.ankle]) points[i].visibility = right
  return { points }
}

function frames(count: number, left: number, right: number) {
  return Array.from({ length: count }, () => frame(left, right))
}

describe('legVisibility', () => {
  it('averages the three joints rather than trusting one', () => {
    // A knee that is briefly well seen does not rescue a leg that is not.
    const { points } = frame(0.1, 0.7)
    points[LANDMARK.LEFT_KNEE].visibility = 1

    expect(legVisibility(points, LEFT_LEG)).toBeCloseTo(0.4)
    expect(legVisibility(points, RIGHT_LEG)).toBeCloseTo(0.7)
  })
})

describe('clipLeg', () => {
  // Real numbers from the test footage: far leg 0.48, near leg 0.93.
  it('picks the leg the camera sees better', () => {
    expect(clipLeg(frames(10, 0.48, 0.93))).toBe(RIGHT_LEG)
    expect(clipLeg(frames(10, 0.93, 0.48))).toBe(LEFT_LEG)
  })

  it('keeps one leg when the other is seen better for a few frames', () => {
    const clip = [...frames(4, 0.9, 0.6), ...frames(40, 0.5, 0.9), ...frames(4, 0.9, 0.6)]
    expect(clipLeg(clip)).toBe(RIGHT_LEG)
  })

  it('is unaffected by mirroring, which is the whole point', () => {
    // A front-camera video is mirrored, so the leg MediaPipe calls "left" is
    // physically the right one. Choosing by confidence rather than by name
    // means we still measure the leg nearest the lens.
    const recorded = frame(0.48, 0.93)
    const mirrored = frame(0.93, 0.48)

    expect(legVisibility(recorded.points, clipLeg([recorded]))).toBeCloseTo(0.93)
    expect(legVisibility(mirrored.points, clipLeg([mirrored]))).toBeCloseTo(0.93)
  })

  it('still returns a leg when both are badly seen, or nothing was', () => {
    // Refusing the clip is a decision for the caller, not for this function.
    expect(clipLeg(frames(3, 0.1, 0.2))).toBe(RIGHT_LEG)
    expect(clipLeg([])).toBe(LEFT_LEG)
  })
})
