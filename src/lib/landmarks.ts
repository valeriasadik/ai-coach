import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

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

/** The three leg joints on whichever side of the body we decided to measure. */
export type LegSide = {
  hip: number
  knee: number
  ankle: number
  /** Mean visibility of those three joints, 0 to 1. */
  confidence: number
}

function meanVisibility(points: NormalizedLandmark[], indices: number[]): number {
  const total = indices.reduce((sum, i) => sum + points[i].visibility, 0)
  return total / indices.length
}

/**
 * Choose the leg facing the camera.
 *
 * The camera only ever sees one side of the body properly; the far leg is
 * behind the near one, so the model estimates it rather than seeing it and its
 * coordinates are unreliable. On the test footage the far knee averages 0.48
 * confidence and the near knee 0.93.
 *
 * The choice is made by confidence and never by name, because a mirrored
 * (front-camera) video swaps left and right. Mirroring can change which leg is
 * *called* left. It cannot change which leg is nearest the lens.
 */
export function nearSide(points: NormalizedLandmark[]): LegSide {
  const left = meanVisibility(points, [
    LANDMARK.LEFT_HIP,
    LANDMARK.LEFT_KNEE,
    LANDMARK.LEFT_ANKLE,
  ])
  const right = meanVisibility(points, [
    LANDMARK.RIGHT_HIP,
    LANDMARK.RIGHT_KNEE,
    LANDMARK.RIGHT_ANKLE,
  ])

  return right > left
    ? {
        hip: LANDMARK.RIGHT_HIP,
        knee: LANDMARK.RIGHT_KNEE,
        ankle: LANDMARK.RIGHT_ANKLE,
        confidence: right,
      }
    : {
        hip: LANDMARK.LEFT_HIP,
        knee: LANDMARK.LEFT_KNEE,
        ankle: LANDMARK.LEFT_ANKLE,
        confidence: left,
      }
}
