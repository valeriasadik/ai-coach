import type { Landmark } from '@mediapipe/tasks-vision'

/**
 * The angle at point `b`, formed by the lines b->a and b->c, in degrees.
 *
 * Feed this worldLandmarks, never the normalized ones. Normalized x and y are
 * fractions of the frame width and height, which are different numbers on any
 * video that is not square, so the two axes are scaled differently and every
 * angle comes out distorted. On a 478x850 clip the same knee read 89.2 degrees
 * from normalized coordinates and 61.9 degrees once scaled back to pixels.
 */
export function angle(a: Landmark, b: Landmark, c: Landmark): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
  const v2 = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z }

  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z
  const m1 = Math.hypot(v1.x, v1.y, v1.z)
  const m2 = Math.hypot(v2.x, v2.y, v2.z)

  if (m1 === 0 || m2 === 0) return Number.NaN

  // Floating point can push the cosine just past 1 or -1, which makes acos NaN.
  const cosine = Math.min(1, Math.max(-1, dot / (m1 * m2)))

  return (Math.acos(cosine) * 180) / Math.PI
}
