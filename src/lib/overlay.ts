import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { LANDMARK, nearSide } from './landmarks'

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

export function markedJoints(points: NormalizedLandmark[]): MarkedJoint[] {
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

type Style = {
  /** Diameter of the disc behind each number, in pixels. */
  radius: number
  font: string
  fill: string
  text: string
}

/**
 * Draw a numbered disc on each measured joint.
 *
 * Sizes are given in canvas pixels, which are the video's own pixels - a
 * portrait phone clip and a landscape one need different numbers for the same
 * apparent size, so the caller scales them from the canvas height rather than
 * hard-coding.
 */
export function drawJointNumbers(
  ctx: CanvasRenderingContext2D,
  points: NormalizedLandmark[],
  style: Style,
): void {
  const width = ctx.canvas.width
  const height = ctx.canvas.height

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = style.font

  for (const joint of markedJoints(points)) {
    const point = points[joint.index]
    if (!point) continue

    const x = point.x * width
    const y = point.y * height

    ctx.beginPath()
    ctx.arc(x, y, style.radius, 0, Math.PI * 2)
    ctx.fillStyle = style.fill
    ctx.fill()
    ctx.lineWidth = Math.max(1, style.radius * 0.18)
    ctx.strokeStyle = style.text
    ctx.stroke()

    ctx.fillStyle = style.text
    ctx.fillText(joint.label, x, y + style.radius * 0.06)
  }

  ctx.restore()
}
