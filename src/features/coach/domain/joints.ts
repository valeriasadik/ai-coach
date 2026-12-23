import type { Leg } from './landmarks'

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

export function markedJoints(leg: Leg): MarkedJoint[] {
  return [
    { label: '1', name: 'shoulder', index: leg.shoulder },
    { label: '2', name: 'hip', index: leg.hip },
    { label: '3', name: 'knee', index: leg.knee },
    { label: '4', name: 'ankle', index: leg.ankle },
  ]
}
