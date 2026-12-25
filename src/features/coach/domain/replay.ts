import { repScore } from './checks'
import type { SetReview } from './review'
import type { FramePoint, FrameSample, FramingFrame } from './types'

/**
 * What the replay shows at any moment of the clip.
 *
 * The model ran about ten times a second during the analysis; the replay runs
 * at the screen's rate. Everything here is read from the stored analysis and
 * interpolated between analysed frames, so playback never runs the model
 * again and looks the same on every device.
 */

/** Further than this from an analysed frame, the pose is not shown rather than guessed. */
const MAX_GAP_SECONDS = 0.35

/** Seconds before and after a moment between which its speed is measured. */
const SPEED_REACH_SECONDS = 0.2

export type Phase = 'Getting ready' | 'Lowering' | 'Bottom' | 'Rising' | 'Standing' | 'Set done'

export type ReplayState = {
  /** The rep being done now, or the last one finished; null before the first. */
  rep: number | null
  total: number
  phase: Phase
  /** Score of each rep that has finished by now; reps still to come are absent. */
  finished: { rep: number; score: number | null }[]
  /** True once the last rep has finished: time to show the one fix. */
  setDone: boolean
}

function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k
}

/** The two analysed entries either side of `t`, and how far between them `t` is. */
function bracket<T extends { t: number }>(items: readonly T[], t: number): [T, T, number] | null {
  if (items.length === 0) return null
  if (t <= items[0].t) return [items[0], items[0], 0]
  const last = items[items.length - 1]
  if (t >= last.t) return [last, last, 0]

  let low = 0
  let high = items.length - 1
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (items[middle].t <= t) low = middle
    else high = middle
  }
  const a = items[low]
  const b = items[high]
  return [a, b, b.t === a.t ? 0 : (t - a.t) / (b.t - a.t)]
}

/** The skeleton at `t`, blended from the analysed frames around it. */
export function poseAt(frames: readonly FramingFrame[], t: number): FramePoint[] | null {
  const found = bracket(frames, t)
  if (!found) return null
  const [a, b, k] = found
  if (Math.min(Math.abs(t - a.t), Math.abs(b.t - t)) > MAX_GAP_SECONDS) return null
  return a.points.map((p, i) => {
    const q = b.points[i]
    return {
      x: lerp(p.x, q.x, k),
      y: lerp(p.y, q.y, k),
      visibility: Math.min(p.visibility, q.visibility),
    }
  })
}

export type LiveValues = {
  hipY: number
  kneeAngle: number
  trunkLean: number
}

export function valuesAt(samples: readonly FrameSample[], t: number): LiveValues | null {
  const found = bracket(samples, t)
  if (!found) return null
  const [a, b, k] = found
  return {
    hipY: lerp(a.hipY, b.hipY, k),
    kneeAngle: lerp(a.kneeAngle, b.kneeAngle, k),
    trunkLean: lerp(a.trunkLean, b.trunkLean, k),
  }
}

/**
 * Upward speed of the hip at `t`, in frame-heights per second; 0 while lowering.
 *
 * Measured from a moment before to a moment after, and not between two frames in
 * a row: those are so close together that a point shaking by a hair looks like
 * speed. In the calibration clips that made "Best" read up to 40% more than
 * "Faster". Give it the samples of `samplesOfSet`, and both read the same.
 */
export function riseSpeedAt(samples: readonly FrameSample[], t: number): number {
  if (samples.length === 0) return 0
  const from = Math.max(samples[0].t, t - SPEED_REACH_SECONDS)
  const to = Math.min(samples[samples.length - 1].t, t + SPEED_REACH_SECONDS)
  const before = valuesAt(samples, from)
  const after = valuesAt(samples, to)
  if (!before || !after || to <= from) return 0
  // y grows downwards: a falling hipY is the body rising.
  return Math.max(0, (before.hipY - after.hipY) / (to - from))
}

export function replayState(review: SetReview, t: number): ReplayState {
  const reps = review.analysis.reps
  const total = reps.length
  const finished = reps
    .filter((rep) => rep.endT <= t)
    .map((rep) => {
      const checks = review.reps.find((r) => r.rep === rep.index)
      return { rep: rep.index, score: checks ? repScore(checks) : null }
    })

  if (total === 0) return { rep: null, total, phase: 'Getting ready', finished, setDone: false }

  const current = reps.find((rep) => t >= rep.startT && t <= rep.endT)
  if (current) {
    const halfPause = current.pauseSeconds / 2
    const phase: Phase =
      t < current.bottomT - halfPause
        ? 'Lowering'
        : t <= current.bottomT + halfPause
          ? 'Bottom'
          : 'Rising'
    return { rep: current.index, total, phase, finished, setDone: false }
  }

  if (t < reps[0].startT)
    return { rep: null, total, phase: 'Getting ready', finished, setDone: false }

  const setDone = t > reps[total - 1].endT
  return {
    rep: finished.length > 0 ? finished[finished.length - 1].rep : null,
    total,
    phase: setDone ? 'Set done' : 'Standing',
    finished,
    setDone,
  }
}
