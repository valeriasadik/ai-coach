import { markedJoints } from '../domain/joints'
import type { FramePoint } from '../domain/types'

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
  points: FramePoint[],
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
