import type { FrameSize } from './framing'
import { clipLeg, inFrame, seen, type Leg } from './landmarks'
import { median } from './stats'
import type { FramePoint, FramingFrame } from './types'

/** The part of a clip, in seconds, where the person stands in their working place. */
export type SetWindow = { start: number; end: number }

/**
 * How much bigger than usual the body may look before it counts as walking to
 * or from the phone. On the calibration clips every value from 1.10 to 1.25
 * keeps all the reps, so this sits in the middle and is not a fine-tuned number.
 */
const MAX_SIZE_RATIO = 1.15
/** A few badly read frames do not end the set. */
const MAX_GAP_SECONDS = 0.5
/** One slow rep. Anything shorter is not a set. */
const MIN_WINDOW_SECONDS = 2

/**
 * Leaves out the walk from the phone and back, which moves the hip more than a
 * squat does and hides the real reps.
 *
 * Only a BIGGER body counts as walking. A smaller one does not: from the front,
 * squatting shortens the thigh in the image down to 60%. Nor does a head out of
 * frame, which happens at the bottom of good reps. Walking in from the side, or
 * standing still before the first rep, stays in the window.
 *
 * "Usual" is the median of the clip, so the set must last longer than the walks.
 * null when no part of the clip looks like a set.
 */
export function findSetWindow(frames: readonly FramingFrame[], size: FrameSize): SetWindow | null {
  if (frames.length === 0) return null

  const leg = clipLeg(frames)
  const lengths = frames.map(({ points }) => bodyLength(points, leg, size))
  const biggest = median(lengths) * MAX_SIZE_RATIO

  let longest: SetWindow | null = null
  let current: SetWindow | null = null
  frames.forEach(({ t, points }, i) => {
    const ankle = points[leg.ankle]
    if (lengths[i] > biggest || !seen(ankle) || !inFrame(ankle)) return

    current =
      current && t - current.end <= MAX_GAP_SECONDS ? { ...current, end: t } : { start: t, end: t }
    if (!longest || duration(current) > duration(longest)) longest = current
  })

  return longest && duration(longest) >= MIN_WINDOW_SECONDS ? longest : null
}

/** The part of a clip's data that belongs to the set; all of it when no set was found. */
export function inWindow<T extends { t: number }>(
  items: readonly T[],
  window: SetWindow | null,
): T[] {
  return window ? items.filter(({ t }) => t >= window.start && t <= window.end) : [...items]
}

function duration({ start, end }: SetWindow): number {
  return end - start
}

/** Shoulder to hip to knee to ankle, in pixels: side on, it barely changes while squatting. */
function bodyLength(points: readonly FramePoint[], leg: Leg, size: FrameSize): number {
  const distance = (a: FramePoint, b: FramePoint) =>
    Math.hypot((a.x - b.x) * size.width, (a.y - b.y) * size.height)

  return (
    distance(points[leg.shoulder], points[leg.hip]) +
    distance(points[leg.hip], points[leg.knee]) +
    distance(points[leg.knee], points[leg.ankle])
  )
}
