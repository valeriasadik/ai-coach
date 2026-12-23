import type { FramePoint } from './types'

/**
 * The indices we care about in MediaPipe's 33-point pose model.
 *
 * `points[25]` means nothing when you come back to it in a month.
 */
export const LANDMARK = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const

const SEEN = 0.5
/** Points closer to the edge than this are treated as cut off. */
const EDGE = 0.01

export function seen(point: FramePoint | undefined): point is FramePoint {
  return point !== undefined && point.visibility >= SEEN
}

export function inFrame(point: FramePoint): boolean {
  return point.x > EDGE && point.x < 1 - EDGE && point.y > EDGE && point.y < 1 - EDGE
}

/** The joints of one side of the body that the app measures. */
export type Leg = {
  shoulder: number
  hip: number
  knee: number
  ankle: number
}

export const LEFT_LEG: Leg = {
  shoulder: LANDMARK.LEFT_SHOULDER,
  hip: LANDMARK.LEFT_HIP,
  knee: LANDMARK.LEFT_KNEE,
  ankle: LANDMARK.LEFT_ANKLE,
}

export const RIGHT_LEG: Leg = {
  shoulder: LANDMARK.RIGHT_SHOULDER,
  hip: LANDMARK.RIGHT_HIP,
  knee: LANDMARK.RIGHT_KNEE,
  ankle: LANDMARK.RIGHT_ANKLE,
}

/** How well the model saw this leg in one frame, 0 to 1. Hip, knee and ankle count the same. */
export function legVisibility(points: readonly FramePoint[], leg: Leg): number {
  return (
    (points[leg.hip].visibility + points[leg.knee].visibility + points[leg.ankle].visibility) / 3
  )
}

/**
 * Choose the leg facing the camera, once for the whole clip.
 *
 * The camera only ever sees one side of the body properly; the far leg is
 * behind the near one, so the model estimates it rather than seeing it and its
 * coordinates are unreliable. On the test footage the far knee averages 0.48
 * confidence and the near knee 0.93.
 *
 * Once, and not frame by frame: in six of the seven calibration clips the best
 * seen leg changes for a few frames, usually while turning. Following it would
 * make the measurements jump from one leg to the other.
 *
 * The choice is made by confidence and never by name, because a mirrored
 * (front-camera) video swaps left and right. Mirroring can change which leg is
 * *called* left. It cannot change which leg is nearest the lens.
 */
export function clipLeg(frames: readonly { points: readonly FramePoint[] }[]): Leg {
  let left = 0
  let right = 0
  for (const { points } of frames) {
    left += legVisibility(points, LEFT_LEG)
    right += legVisibility(points, RIGHT_LEG)
  }
  return right > left ? RIGHT_LEG : LEFT_LEG
}
