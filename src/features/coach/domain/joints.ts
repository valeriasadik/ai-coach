import { LANDMARK, nearSide } from './landmarks'
import type { FramePoint } from './types'

/**
 * The joints the app actually measures, in the order a lifter reads a body:
 * top to bottom.
 *
 * Numbering all 33 landmarks would be noise - most of them are face points
 * that no measurement uses. Numbering only the four that feed a number on
 * screen turns the overlay into a key: every label on the video can be
 * traced to a column in the table.
 */
export type MarkedJoint = {
  label: string
  name: string
  index: number
}

export function markedJoints(points: FramePoint[]): MarkedJoint[] {
  const side = nearSide(points)
  const shoulder =
    side.hip === LANDMARK.RIGHT_HIP ? LANDMARK.RIGHT_SHOULDER : LANDMARK.LEFT_SHOULDER

  return [
    { label: '1', name: 'shoulder', index: shoulder },
    { label: '2', name: 'hip', index: side.hip },
    { label: '3', name: 'knee', index: side.knee },
    { label: '4', name: 'ankle', index: side.ankle },
  ]
}
