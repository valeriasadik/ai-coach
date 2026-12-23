import { smooth } from './signal'
import { median } from './stats'
import type { FrameSample } from './types'

/**
 * A dip counts as a repetition when it stands out at least this much compared
 * with a typical dip of the clip: the median, so that one odd movement cannot
 * hide the real repetitions. On the calibration clips the shallowest repetition
 * is 0.58 of the median, and the clearest movement that is not one is 0.16.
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

/**
 * How much the hip may dip again before a turning point counts as the top of
 * a repetition, as a share of that repetition's own depth. Smoothing removes
 * most of the wobble; this absorbs the rest.
 */
const TOP_TOLERANCE_FRACTION = 0.05

/** Share of a rep's depth the hip must go down before it counts as lowering. */
const DESCENT_START_FRACTION = 0.05

/**
 * Samples without the hip getting any higher before we call it the top.
 *
 * At ten samples a second this is half a second of no rise. Without it, a
 * stretch of standing perfectly still never ends the walk - the hip is
 * neither rising nor dipping, so nothing says stop, and the repetition grows
 * to swallow the whole clip.
 */
const TOP_PATIENCE = 5

/** How far either side a sample must be the lowest point to be a candidate. */
const PEAK_WINDOW = 2

/** A dip, and the whole signal, must move at least this much, or nobody is squatting. */
const MIN_TOTAL_TRAVEL = 0.04

export type Rep = {
  /** 1-based, in the order they happened. */
  index: number
  /** Seconds: the hip starts to go down. Settling into place comes before. */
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
  /** Trunk lean in degrees at the bottom. 0 is upright. */
  trunkLean: number
  /** Seconds spent going down, and seconds spent coming back up. */
  descentSeconds: number
  ascentSeconds: number
  /** Seconds spent near the bottom (within 10% of the rep's depth): the pause. */
  pauseSeconds: number
  /** Mean confidence across the repetition. */
  confidence: number
}

type Candidate = {
  at: number
  prominence: number
  /** Highest hip either side: where the dip is measured from. */
  left: number
  right: number
  /** Where the movement actually starts and finishes. */
  startAt: number
  endAt: number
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

  const candidates = localPeaks(hip)
    .map((at) => describe(hip, at))
    .filter((c) => c.prominence >= MIN_TOTAL_TRAVEL)
  if (candidates.length === 0) return []

  // A flat bottom gives several candidates in a row and a wobble gives two
  // close together: keep whichever stands out most in each cluster.
  const dips: Candidate[] = []

  for (const candidate of candidates) {
    const previous = dips[dips.length - 1]

    if (previous && times[candidate.at] - times[previous.at] < MIN_SECONDS_BETWEEN_REPS) {
      if (candidate.prominence > previous.prominence) dips[dips.length - 1] = candidate
      continue
    }

    dips.push(candidate)
  }

  const typical = median(dips.map((dip) => dip.prominence))
  const bottoms = dips.filter((dip) => dip.prominence >= typical * MIN_PROMINENCE_FRACTION)

  return bottoms.map((bottom, n) => {
    const within = samples.slice(bottom.startAt, bottom.endAt + 1)
    const meanConfidence =
      within.reduce((sum, s) => sum + s.confidence, 0) / Math.max(1, within.length)

    return {
      index: n + 1,
      startT: times[bottom.startAt],
      bottomT: times[bottom.at],
      endT: times[bottom.endAt],
      travel: bottom.prominence,
      kneeAngle: samples[bottom.at].kneeAngle,
      trunkLean: samples[bottom.at].trunkLean,
      descentSeconds: times[bottom.at] - times[bottom.startAt],
      ascentSeconds: times[bottom.endAt] - times[bottom.at],
      pauseSeconds: pauseNearBottom(hip, times, bottom),
      confidence: meanConfidence,
    }
  })
}

/** Share of a rep's depth that still counts as "at the bottom". */
const BOTTOM_BAND_FRACTION = 0.1

/**
 * How long the hip stays near its lowest point: walk out from the bottom
 * while the hip is within the band, and measure the time between the edges.
 */
function pauseNearBottom(hip: number[], times: number[], bottom: Candidate): number {
  const floor = hip[bottom.at] - bottom.prominence * BOTTOM_BAND_FRACTION
  let first = bottom.at
  let last = bottom.at
  while (first > bottom.startAt && hip[first - 1] >= floor) first--
  while (last < bottom.endAt && hip[last + 1] >= floor) last++
  return times[last] - times[first]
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

  const prominence = hip[at] - Math.max(leftTop, rightTop)
  const tolerance = prominence * TOP_TOLERANCE_FRACTION

  return {
    at,
    prominence,
    left,
    right,
    startAt: descentStart(hip, turningPoint(hip, at, -1, tolerance), at),
    endAt: turningPoint(hip, at, 1, tolerance),
  }
}

/**
 * The last moment before the hip really goes down. From the top, people sway and
 * brace for a second or two: small movements that are not lowering.
 */
function descentStart(hip: number[], top: number, bottom: number): number {
  const standing = hip[top] + (hip[bottom] - hip[top]) * DESCENT_START_FRACTION
  let start = bottom
  while (start > top && hip[start] > standing) start--
  return start
}

/**
 * The top of the repetition: the first point, walking away from the bottom,
 * where the hip stops rising.
 *
 * Not "the highest hip anywhere before the next rep" - that is a different
 * question with a much worse answer. On the test clip it put rep 1's start at
 * the beginning of the video, because nothing before it was lower, and
 * reported a four second descent that was mostly someone standing still
 * getting ready.
 */
function turningPoint(hip: number[], at: number, step: -1 | 1, tolerance: number): number {
  let best = at
  let sinceRise = 0

  for (let i = at + step; i >= 0 && i < hip.length; i += step) {
    // Dipping again by more than the wobble: the rep ended at `best`.
    if (hip[i] > hip[best] + tolerance) break

    if (hip[i] < hip[best]) {
      best = i
      sinceRise = 0
      continue
    }

    // Standing still is also the top, and it is the common case: most people
    // pause between reps rather than turning around instantly.
    if (++sinceRise >= TOP_PATIENCE) break
  }

  return best
}
