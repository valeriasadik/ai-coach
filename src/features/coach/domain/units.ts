import { LANDMARK } from './landmarks'
import type { FramingFrame } from './types'

/**
 * From frame fractions to centimetres, using the user's height.
 *
 * One camera cannot tell how big someone is, but the user can. The tallest
 * the body stands in the clip (nose to ankle, plus the crown and the soles)
 * is their height, which fixes how many centimetres one frame-height is. The
 * reel this copies does exactly this, with pixels instead of fractions.
 *
 * Approximate on purpose: phone video measures agree with lab systems only
 * to within a few centimetres, so the UI marks these numbers with "≈".
 */

const NOSE = 0
const SEEN = 0.5
const NOSE_TO_ANKLE_TO_HEIGHT = 1.12
/** Standing tall happens between reps; the 90th percentile ignores odd frames. */
const STANDING_PERCENTILE = 0.9
const MIN_FRAMES = 5

export const MIN_HEIGHT_CM = 100
export const MAX_HEIGHT_CM = 230

/** Centimetres per frame-height, or null when head and feet were not seen together. */
export function cmPerFrameHeight(frames: readonly FramingFrame[], heightCm: number): number | null {
  if (!(heightCm >= MIN_HEIGHT_CM && heightCm <= MAX_HEIGHT_CM)) return null

  const tallness: number[] = []
  for (const { points } of frames) {
    const head = points[NOSE]
    const left = points[LANDMARK.LEFT_ANKLE]
    const right = points[LANDMARK.RIGHT_ANKLE]
    const ankle = right.visibility > left.visibility ? right : left
    if (head.visibility >= SEEN && ankle.visibility >= SEEN && ankle.y > head.y) {
      tallness.push((ankle.y - head.y) * NOSE_TO_ANKLE_TO_HEIGHT)
    }
  }
  if (tallness.length < MIN_FRAMES) return null

  tallness.sort((a, b) => a - b)
  const standing =
    tallness[Math.min(tallness.length - 1, Math.floor(tallness.length * STANDING_PERCENTILE))]
  return heightCm / standing
}
