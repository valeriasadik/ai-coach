import { smooth } from './signal'
import type { FrameSample } from '../types'

/**
 * A dip counts as a repetition when it stands out at least this much compared
 * with the clearest dip in the clip.
 *
 * The measure is PROMINENCE: how far the hip drops below the standing
 * positions either side of it, not how low it sits in the frame. That
 * distinction is the whole algorithm. An absolute threshold - "hipY above
 * 0.44 is a squat" - breaks the moment the framing drifts, because walking
 * towards the camera moves every number without the body doing anything. The
 * first version of this file used an absolute threshold and reported eight
 * repetitions in a clip containing three.
 */
const MIN_PROMINENCE_FRACTION = 0.4

/** Two bottoms closer together than this are one repetition wobbling. */
const MIN_SECONDS_BETWEEN_REPS = 0.8

/** How far either side a sample must be the lowest point to be a candidate. */
const PEAK_WINDOW = 2

/** The hip must move at least this much overall, or nobody is squatting. */
const MIN_TOTAL_TRAVEL = 0.04

export type Rep = {
  /** 1-based, in the order they happened. */
  index: number
  /** Seconds: standing, before the descent. */
  startT: number
  /** Seconds: the lowest point. */
  bottomT: number
  /** Seconds: standing again, after the ascent. */
  endT: number
  /**
   * How far the hip dropped below the standing positions around it, as a
   * fraction of frame height. Comparable between reps of one clip, not
   * between clips.
   */
  travel: number
  /** Knee angle in degrees at the bottom. Smaller means deeper. */
  kneeAngle: number
  /** Mean confidence across the repetition. */
  confidence: number
}

type Candidate = {
  at: number
  prominence: number
  left: number
  right: number
}

/**
 * Find the repetitions in a set.
 *
 * The signal is the hip's height in the frame. Image coordinates grow
 * downwards, so a repetition is a PEAK in hipY, not a trough: the bigger the
 * number, the lower the hip.
 */
export function findReps(samples: FrameSample[]): Rep[] {
  if (samples.length < PEAK_WINDOW * 2 + 1) return []

  const times = samples.map((s) => s.t)
  const hip = smooth(
    samples.map((s) => s.hipY),
    5,
  )

  if (Math.max(...hip) - Math.min(...hip) < MIN_TOTAL_TRAVEL) return []

  const candidates = localPeaks(hip).map((at) => describe(hip, at))
  if (candidates.length === 0) return []

  const clearest = Math.max(...candidates.map((c) => c.prominence))
  if (clearest < MIN_TOTAL_TRAVEL) return []

  const real = candidates.filter((c) => c.prominence >= clearest * MIN_PROMINENCE_FRACTION)

  // A flat bottom gives several candidates in a row and a wobble gives two
  // close together: keep whichever stands out most in each cluster.
  const bottoms: Candidate[] = []

  for (const candidate of real) {
    const previous = bottoms[bottoms.length - 1]

    if (previous && times[candidate.at] - times[previous.at] < MIN_SECONDS_BETWEEN_REPS) {
      if (candidate.prominence > previous.prominence) bottoms[bottoms.length - 1] = candidate
      continue
    }

    bottoms.push(candidate)
  }

  return bottoms.map((bottom, n) => {
    const within = samples.slice(bottom.left, bottom.right + 1)
    const meanConfidence =
      within.reduce((sum, s) => sum + s.confidence, 0) / Math.max(1, within.length)

    return {
      index: n + 1,
      startT: times[bottom.left],
      bottomT: times[bottom.at],
      endT: times[bottom.right],
      travel: bottom.prominence,
      kneeAngle: samples[bottom.at].kneeAngle,
      confidence: meanConfidence,
    }
  })
}

/** Every sample that is the lowest point in its own neighbourhood. */
function localPeaks(hip: number[]): number[] {
  const peaks: number[] = []

  for (let i = PEAK_WINDOW; i < hip.length - PEAK_WINDOW; i++) {
    let isPeak = true

    for (let j = i - PEAK_WINDOW; j <= i + PEAK_WINDOW; j++) {
      if (hip[j] > hip[i]) {
        isPeak = false
        break
      }
    }

    if (isPeak) peaks.push(i)
  }

  return peaks
}

/**
 * How far a dip stands out, and where it starts and ends.
 *
 * Walk out in both directions until the hip is higher than it is here - that
 * is, until the body has stood back up past this point - tracking the highest
 * the hip gets on the way. The dip's prominence is measured from whichever
 * side came back up less, because that is the shallower of the two shoulders
 * it sits between.
 */
function describe(hip: number[], at: number): Candidate {
  let left = at
  let leftTop = hip[at]

  for (let i = at - 1; i >= 0; i--) {
    if (hip[i] > hip[at]) break
    if (hip[i] < leftTop) {
      leftTop = hip[i]
      left = i
    }
  }

  let right = at
  let rightTop = hip[at]

  for (let i = at + 1; i < hip.length; i++) {
    if (hip[i] > hip[at]) break
    if (hip[i] < rightTop) {
      rightTop = hip[i]
      right = i
    }
  }

  return {
    at,
    prominence: hip[at] - Math.max(leftTop, rightTop),
    left,
    right,
  }
}
