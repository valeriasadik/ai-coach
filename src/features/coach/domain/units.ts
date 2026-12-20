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

export type ScaleInfo = {
  /** Centimetres per frame-height. */
  cmPerFrameHeight: number
  /** The standing frame the scale was taken from: when, and where head and floor are. */
  standingT: number
  headY: number
  floorY: number
  x: number
}

/**
 * Measure the scale and remember the frame it came from, so the app can show
 * the maths ("171 cm is 1,070 px, so one pixel is 0.16 cm") on that frame.
 * null when head and feet were not seen together often enough.
 */
export function measureScale(frames: readonly FramingFrame[], heightCm: number): ScaleInfo | null {
  if (!(heightCm >= MIN_HEIGHT_CM && heightCm <= MAX_HEIGHT_CM)) return null

  const standing: { tall: number; t: number; headY: number; floorY: number; x: number }[] = []
  for (const { t, points } of frames) {
    const head = points[NOSE]
    const left = points[LANDMARK.LEFT_ANKLE]
    const right = points[LANDMARK.RIGHT_ANKLE]
    const ankle = right.visibility > left.visibility ? right : left
    if (head.visibility >= SEEN && ankle.visibility >= SEEN && ankle.y > head.y) {
      const tall = (ankle.y - head.y) * NOSE_TO_ANKLE_TO_HEIGHT
      // The crown sits above the nose by about a twelfth of the body.
      standing.push({ tall, t, headY: ankle.y - tall, floorY: ankle.y, x: ankle.x })
    }
  }
  if (standing.length < MIN_FRAMES) return null

  standing.sort((a, b) => a.tall - b.tall)
  const pick =
    standing[Math.min(standing.length - 1, Math.floor(standing.length * STANDING_PERCENTILE))]
  return {
    cmPerFrameHeight: heightCm / pick.tall,
    standingT: pick.t,
    headY: pick.headY,
    floorY: pick.floorY,
    x: pick.x,
  }
}

/** Centimetres per frame-height, or null when head and feet were not seen together. */
export function cmPerFrameHeight(frames: readonly FramingFrame[], heightCm: number): number | null {
  return measureScale(frames, heightCm)?.cmPerFrameHeight ?? null
}
