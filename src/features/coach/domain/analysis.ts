import { findReps, type Rep } from './reps'
import { derivative, smooth } from './signal'
import type { FrameSample } from './types'

/**
 * Below this mean confidence the joints were guessed rather than seen, and
 * the numbers are not worth putting in front of anybody.
 */
const TRUSTWORTHY_CONFIDENCE = 0.5

/** A repetition, measured against the best one in the same set. */
export type RepResult = {
  index: number
  /** Seconds: standing before the descent, the lowest point, standing again. */
  startT: number
  bottomT: number
  endT: number
  /** Hip travel as a fraction of frame height. Times the scale gives cm. */
  travel: number
  /** Depth as a share of the deepest repetition in this set. 1 = the deepest. */
  depthRatio: number
  /** Peak rise speed in frame-heights per second. Times the scale gives cm/s. */
  riseSpeed: number
  /** Peak rise speed as a share of the fastest repetition. 1 = the fastest. */
  speedRatio: number
  /** Degrees. Smaller is deeper. */
  kneeAngle: number
  /** Degrees from upright at the bottom. */
  trunkLean: number
  /** Seconds down, seconds up. A set that slows usually slows on the way up. */
  descentSeconds: number
  ascentSeconds: number
  /** Seconds near the bottom. */
  pauseSeconds: number
  confidence: number
}

export type SetAnalysis = {
  reps: RepResult[]
  /** Index of the repetition everything is compared against for depth. */
  deepestRep: number | null
  /** Index of the fastest repetition. */
  fastestRep: number | null
  meanConfidence: number
  trustworthy: boolean
  /** What to tell the user, or null when there is nothing to say. */
  advice: string | null
}

/**
 * Peak upward speed during the ascent of a repetition.
 *
 * Image y grows downwards, so rising means hipY falling, and the speed is the
 * negated derivative. The unit is frame-heights per second, NOT metres per
 * second: a single camera cannot tell how big you are. That is fine, because
 * nothing here uses the absolute value - only the ratio between repetitions
 * of the same clip, where the unknown scale is identical and cancels out.
 *
 * This is the idea behind velocity-based training: as you fatigue, the bar
 * slows down, and the drop against your own best rep of the set is the
 * signal.
 */
function peakRiseSpeed(samples: FrameSample[], rep: Rep): number {
  const ascent = samples.filter((s) => s.t >= rep.bottomT && s.t <= rep.endT)
  if (ascent.length < 3) return 0

  const hip = smooth(
    ascent.map((s) => s.hipY),
    3,
  )
  const speeds = derivative(
    hip,
    ascent.map((s) => s.t),
  ).map((v) => -v) // falling hipY is rising body

  return Math.max(0, ...speeds)
}

function ratio(value: number, best: number): number {
  if (!Number.isFinite(value) || best <= 0) return 0
  return value / best
}

/** Turn a clip's samples into the set's repetitions, each compared to the best. */
export function analyseSet(samples: FrameSample[]): SetAnalysis {
  const meanConfidence =
    samples.length === 0 ? 0 : samples.reduce((sum, s) => sum + s.confidence, 0) / samples.length

  const trustworthy = meanConfidence >= TRUSTWORTHY_CONFIDENCE

  const reps = findReps(samples)

  if (reps.length === 0) {
    return {
      reps: [],
      deepestRep: null,
      fastestRep: null,
      meanConfidence,
      trustworthy,
      advice: trustworthy
        ? 'No repetitions found. Make sure the whole set is in the clip and your body stays in frame.'
        : couldNotSeeYou(meanConfidence),
    }
  }

  const speeds = reps.map((rep) => peakRiseSpeed(samples, rep))

  const bestTravel = Math.max(...reps.map((r) => r.travel))
  const bestSpeed = Math.max(...speeds)

  const results: RepResult[] = reps.map((rep, i) => ({
    index: rep.index,
    startT: rep.startT,
    bottomT: rep.bottomT,
    endT: rep.endT,
    travel: rep.travel,
    depthRatio: ratio(rep.travel, bestTravel),
    riseSpeed: speeds[i],
    speedRatio: ratio(speeds[i], bestSpeed),
    kneeAngle: rep.kneeAngle,
    trunkLean: rep.trunkLean,
    descentSeconds: rep.descentSeconds,
    ascentSeconds: rep.ascentSeconds,
    pauseSeconds: rep.pauseSeconds,
    confidence: rep.confidence,
  }))

  const deepest = results.reduce((a, b) => (b.depthRatio > a.depthRatio ? b : a))
  const fastest = results.reduce((a, b) => (b.speedRatio > a.speedRatio ? b : a))

  return {
    reps: results,
    deepestRep: deepest.index,
    fastestRep: fastest.index,
    meanConfidence,
    trustworthy,
    advice: trustworthy ? null : couldNotSeeYou(meanConfidence),
  }
}

function couldNotSeeYou(confidence: number): string {
  return `Half of those joints were guessed, not seen (confidence ${confidence.toFixed(
    2,
  )}). Film again from the side, standing further back, with your whole body in frame.`
}
