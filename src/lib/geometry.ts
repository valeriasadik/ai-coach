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

/**
 * How far the trunk is tilted from upright, in degrees. 0 is perfectly
 * vertical; 90 would be folded flat.
 *
 * Deliberately computed from the normalized landmarks scaled back to pixels,
 * NOT from worldLandmarks. Everywhere else world space is the right choice,
 * because angles there are undistorted. Here it is the wrong one: forward
 * lean lives in the z axis, and z is the component the model guesses hardest
 * - on the test footage a single ankle's z swung from 1.163 to 0.056 between
 * frames. x and y are seen, not inferred, and for a side-on camera forward
 * lean shows up as horizontal displacement in the image, which x measures
 * directly.
 *
 * Scaling to pixels first matters for the same reason angles always need it:
 * x is a fraction of the width and y a fraction of the height, so on a
 * 478x850 clip an unscaled angle is wrong by a factor of nearly two.
 */
export function trunkLeanDegrees(
  shoulder: { x: number; y: number },
  hip: { x: number; y: number },
  frameWidth: number,
  frameHeight: number,
): number {
  if (frameWidth <= 0 || frameHeight <= 0) return Number.NaN

  const horizontal = Math.abs(shoulder.x - hip.x) * frameWidth
  const vertical = Math.abs(shoulder.y - hip.y) * frameHeight

  if (horizontal === 0 && vertical === 0) return Number.NaN

  return (Math.atan2(horizontal, vertical) * 180) / Math.PI
}
