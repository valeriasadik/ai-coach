import { angle, trunkLeanDegrees } from './geometry'
import { LANDMARK, type LegSide } from './landmarks'
import type { FrameSize } from './framing'
import type { FramePoint, FrameSample, Point3D } from './types'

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
  side: LegSide
}

/**
 * Turns the pose of one frame into the numbers every rule reads.
 *
 * Positions (`hipY`, `kneeY`) come from the points on screen. The knee angle
 * comes from world space, because on screen it would be distorted. The trunk is
 * the deliberate exception: see trunkLeanDegrees.
 */
export function toFrameSample({ t, points, world, size, side }: PoseOfFrame): FrameSample {
  const shoulder =
    side.hip === LANDMARK.RIGHT_HIP ? LANDMARK.RIGHT_SHOULDER : LANDMARK.LEFT_SHOULDER

  return {
    t,
    hipY: points[side.hip].y,
    kneeY: points[side.knee].y,
    kneeAngle: angle(world[side.hip], world[side.knee], world[side.ankle]),
    trunkLean: trunkLeanDegrees(points[shoulder], points[side.hip], size.width, size.height),
    confidence: side.confidence,
  }
}
