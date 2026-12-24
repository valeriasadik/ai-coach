import { angle, shinLeanDegrees, thighAngleDegrees, trunkLeanDegrees } from './geometry'
import { clipLeg, LANDMARK, legVisibility, seen, type Leg } from './landmarks'
import type { FrameSize } from './framing'
import type { FramePoint, FrameSample, FramingFrame, Point3D } from './types'

export type PoseOfFrame = {
  /** Seconds into the video. */
  t: number
  /** The 33 points as fractions of the frame. */
  points: readonly FramePoint[]
  /** The same 33 points in metric 3D space. */
  world: readonly Point3D[]
  /** Size of the video frame, in pixels. */
  size: FrameSize
  /** The leg to measure. */
  leg: Leg
}

/**
 * Turns the pose of one frame into the numbers every rule reads.
 *
 * The hip height comes from the points on screen. The knee angle comes from
 * world space, because on screen it would be distorted. The trunk, the thigh
 * and the shin are the deliberate exceptions: see trunkLeanDegrees.
 */
export function toFrameSample({ t, points, world, size, leg }: PoseOfFrame): FrameSample {
  return {
    t,
    hipY: points[leg.hip].y,
    thighAngle: thighAngleDegrees(points[leg.hip], points[leg.knee], size.width, size.height),
    kneeAngle: angle(world[leg.hip], world[leg.knee], world[leg.ankle]),
    trunkLean: trunkLeanDegrees(points[leg.shoulder], points[leg.hip], size.width, size.height),
    shinLean: shinLeanDegrees(
      points[leg.hip],
      points[leg.knee],
      points[leg.ankle],
      size.width,
      size.height,
    ),
    ankleGap: ankleGap(points, leg, size),
    confidence: legVisibility(points, leg),
  }
}

/**
 * Only the horizontal distance: from the side it is front to back, while the far
 * foot is always a little higher on screen because it is further away.
 */
function ankleGap(points: readonly FramePoint[], leg: Leg, size: FrameSize): number {
  const left = points[LANDMARK.LEFT_ANKLE]
  const right = points[LANDMARK.RIGHT_ANKLE]
  if (!seen(left) || !seen(right)) return Number.NaN

  const knee = points[leg.knee]
  const ankle = points[leg.ankle]
  const shin = Math.hypot((knee.x - ankle.x) * size.width, (knee.y - ankle.y) * size.height)
  return shin > 0 ? (Math.abs(left.x - right.x) * size.width) / shin : Number.NaN
}

/** Every frame of a clip, all measured on the same leg. `world` follows the order of `frames`. */
export function toFrameSamples(
  frames: readonly FramingFrame[],
  world: readonly (readonly Point3D[])[],
  size: FrameSize,
): FrameSample[] {
  const leg = clipLeg(frames)
  return frames.map(({ t, points }, i) => toFrameSample({ t, points, world: world[i], size, leg }))
}
