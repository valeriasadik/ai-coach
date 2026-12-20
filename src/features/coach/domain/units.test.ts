import { describe, expect, it } from 'vitest'
import type { FramePoint, FramingFrame } from './types'
import { cmPerFrameHeight, measureScale } from './units'

function frame(noseY: number, ankleY: number, visibility = 0.9): FramingFrame {
  const points: FramePoint[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility }))
  points[0] = { x: 0.5, y: noseY, visibility }
  points[27] = { x: 0.5, y: ankleY, visibility }
  points[28] = { x: 0.5, y: ankleY, visibility: visibility / 2 }
  return { t: 0, points }
}

describe('cmPerFrameHeight', () => {
  it('turns a 171 cm person filling 76% of the frame into cm per frame-height', () => {
    // Nose 0.15 to ankle 0.828: 0.678 × 1.12 ≈ 0.76 of the frame.
    const frames = Array.from({ length: 20 }, () => frame(0.15, 0.828))
    expect(cmPerFrameHeight(frames, 171)).toBeCloseTo(171 / (0.678 * 1.12), 5)
  })

  it('uses standing frames, not the bottom of a squat', () => {
    const squatting = Array.from({ length: 15 }, () => frame(0.35, 0.828))
    const standing = Array.from({ length: 5 }, () => frame(0.15, 0.828))
    expect(cmPerFrameHeight([...squatting, ...standing], 171)).toBeCloseTo(171 / (0.678 * 1.12), 5)
  })

  it('refuses without a believable height or without head and feet', () => {
    const frames = Array.from({ length: 20 }, () => frame(0.15, 0.828))
    expect(cmPerFrameHeight(frames, 17.1)).toBeNull()
    expect(
      cmPerFrameHeight(
        Array.from({ length: 20 }, () => frame(0.15, 0.828, 0.2)),
        171,
      ),
    ).toBeNull()
  })

  it('remembers the standing frame it measured, for the maths screen', () => {
    const frames = Array.from({ length: 20 }, (_, i) => ({ ...frame(0.15, 0.828), t: i / 10 }))
    const scale = measureScale(frames, 171)
    expect(scale).toMatchObject({ floorY: 0.828 })
    expect(scale?.headY).toBeCloseTo(0.828 - 0.678 * 1.12)
  })
})
