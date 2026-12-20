import { LANDMARK } from './landmarks'
import type { FramePoint, FramingFrame } from './types'

/**
 * Is the camera set up so the numbers can be trusted?
 *
 * Every check reads landmarks only, so it costs nothing and runs on the same
 * frames the analysis already walked. A check that cannot be judged says
 * "unknown" rather than guessing "ok": the set-up card must never reassure
 * about something it did not see.
 */

export type CameraView = 'side' | 'angled' | 'front'
export type FramingStatus = 'ok' | 'fix' | 'unknown'
export type FramingCheckId = 'wholeBody' | 'distance' | 'view' | 'steady' | 'visibility'

export type FramingCheck = {
  id: FramingCheckId
  label: string
  status: FramingStatus
  /** One sentence: what was seen, or what to change. */
  detail: string
}

export type FramingReport = {
  checks: FramingCheck[]
  /** The view the clip was filmed from, or null when it could not be told. */
  view: CameraView | null
  /** True when no check asks for a fix. Unknown checks do not block. */
  ready: boolean
}

export type FrameSize = { width: number; height: number }

const NOSE = 0
/** Points closer to the edge than this are treated as cut off. */
const EDGE = 0.01
const SEEN = 0.5
/** Share of frames that must show the whole body. */
const WHOLE_BODY_SHARE = 0.9
/** Body height as a share of frame height. */
const MIN_FILL = 0.45
const MAX_FILL = 0.92
/**
 * Nose to ankle is shorter than the whole body: the crown is above the nose
 * and the soles below the ankles. Roughly 1.12 for an adult.
 */
const NOSE_TO_ANKLE_TO_HEIGHT = 1.12
/** Shoulder width ÷ torso length, in pixels. Front-on ≈ 0.75, 45° ≈ 0.5, side ≈ 0.15. */
const SIDE_MAX_RATIO = 0.3
const ANGLED_MAX_RATIO = 0.6
/** Feet drift (as a share of body height) above which the phone moved. */
const MAX_FEET_DRIFT = 0.06
const MIN_VISIBILITY = 0.7
/** Fewer frames than this and nothing can be judged. */
const MIN_FRAMES = 5

const VIEW_WORDS: Record<CameraView, string> = {
  side: 'from the side',
  angled: 'at an angle',
  front: 'from the front',
}

function seen(point: FramePoint | undefined): point is FramePoint {
  return point !== undefined && point.visibility >= SEEN
}

function inFrame(point: FramePoint): boolean {
  return point.x > EDGE && point.x < 1 - EDGE && point.y > EDGE && point.y < 1 - EDGE
}

/** The ankle the camera sees better in this frame. */
function nearAnkle(points: FramePoint[]): FramePoint {
  const left = points[LANDMARK.LEFT_ANKLE]
  const right = points[LANDMARK.RIGHT_ANKLE]
  return right.visibility > left.visibility ? right : left
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
}

function percentile(values: number[], share: number): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]
}

function percent(share: number): string {
  return `${Math.round(share * 100)}%`
}

export function classifyView(ratio: number): CameraView {
  if (ratio < SIDE_MAX_RATIO) return 'side'
  if (ratio < ANGLED_MAX_RATIO) return 'angled'
  return 'front'
}

function unknown(id: FramingCheckId, label: string, detail: string): FramingCheck {
  return { id, label, status: 'unknown', detail }
}

export function checkFraming(
  frames: readonly FramingFrame[],
  size: FrameSize,
  expected: CameraView,
): FramingReport {
  if (frames.length < MIN_FRAMES || size.width <= 0 || size.height <= 0) {
    const detail = 'Not enough of the clip showed a person to judge this.'
    return {
      view: null,
      ready: true,
      checks: [
        unknown('wholeBody', 'Whole body in frame', detail),
        unknown('distance', 'Distance', detail),
        unknown('view', 'Camera angle', detail),
        unknown('steady', 'Phone still', detail),
        unknown('visibility', 'Light and contrast', detail),
      ],
    }
  }

  const checks = [
    wholeBody(frames),
    distance(frames),
    ...viewAndSteady(frames, size, expected),
    visibility(frames),
  ]
  const viewCheck = checks.find((check) => check.id === 'view')

  return {
    checks: checks.map(({ view: _view, ...check }) => check),
    view: viewCheck?.view ?? null,
    ready: checks.every((check) => check.status !== 'fix'),
  }
}

type Internal = FramingCheck & { view?: CameraView | null }

function wholeBody(frames: readonly FramingFrame[]): Internal {
  let complete = 0
  let headCut = 0
  let feetCut = 0

  for (const { points } of frames) {
    const head = points[NOSE]
    const ankle = nearAnkle(points)
    const headOk = seen(head) && inFrame(head)
    const feetOk = seen(ankle) && inFrame(ankle)
    if (headOk && feetOk) complete++
    if (!headOk) headCut++
    if (!feetOk) feetCut++
  }

  const share = complete / frames.length
  if (share >= WHOLE_BODY_SHARE) {
    return {
      id: 'wholeBody',
      label: 'Whole body in frame',
      status: 'ok',
      detail: 'Head to feet in every part of the set.',
    }
  }

  const cut = feetCut >= headCut ? 'your feet are' : 'your head is'
  return {
    id: 'wholeBody',
    label: 'Whole body in frame',
    status: 'fix',
    detail: `In ${percent(1 - share)} of the clip ${cut} out of frame. Move the phone back so head and feet always show.`,
  }
}

function distance(frames: readonly FramingFrame[]): Internal {
  const fills: number[] = []
  for (const { points } of frames) {
    const head = points[NOSE]
    const ankle = nearAnkle(points)
    if (seen(head) && seen(ankle) && inFrame(head) && inFrame(ankle)) {
      fills.push((ankle.y - head.y) * NOSE_TO_ANKLE_TO_HEIGHT)
    }
  }
  if (fills.length === 0) {
    return unknown('distance', 'Distance', 'Head and feet were never in frame together.')
  }

  const fill = median(fills)
  if (fill < MIN_FILL) {
    return {
      id: 'distance',
      label: 'Distance',
      status: 'fix',
      detail: `You fill ${percent(fill)} of the frame height. Move closer, to about 2 m, so you fill half or more.`,
    }
  }
  if (fill > MAX_FILL) {
    return {
      id: 'distance',
      label: 'Distance',
      status: 'fix',
      detail: `You fill ${percent(fill)} of the frame height. Step the phone back a little.`,
    }
  }
  return {
    id: 'distance',
    label: 'Distance',
    status: 'ok',
    detail: `You fill ${percent(fill)} of the frame height.`,
  }
}

function viewAndSteady(
  frames: readonly FramingFrame[],
  size: FrameSize,
  expected: CameraView,
): Internal[] {
  const ratios: number[] = []
  const heights: number[] = []
  const feetX: number[] = []
  const feetY: number[] = []

  for (const { points } of frames) {
    const ls = points[LANDMARK.LEFT_SHOULDER]
    const rs = points[LANDMARK.RIGHT_SHOULDER]
    const lh = points[LANDMARK.LEFT_HIP]
    const rh = points[LANDMARK.RIGHT_HIP]
    if (seen(ls) && seen(rs) && seen(lh) && seen(rh)) {
      // Pixels, not fractions: on a portrait clip x and y fractions differ in scale.
      const shoulderWidth = Math.hypot((ls.x - rs.x) * size.width, (ls.y - rs.y) * size.height)
      const torso = Math.hypot(
        ((ls.x + rs.x - lh.x - rh.x) / 2) * size.width,
        ((ls.y + rs.y - lh.y - rh.y) / 2) * size.height,
      )
      if (torso > 0) ratios.push(shoulderWidth / torso)
    }

    const head = points[NOSE]
    const ankle = nearAnkle(points)
    if (seen(ankle) && inFrame(ankle)) {
      feetX.push(ankle.x * size.width)
      feetY.push(ankle.y * size.height)
      if (seen(head)) heights.push((ankle.y - head.y) * size.height * NOSE_TO_ANKLE_TO_HEIGHT)
    }
  }

  let view: Internal
  if (ratios.length === 0) {
    view = {
      ...unknown('view', 'Camera angle', 'Shoulders and hips were not seen clearly.'),
      view: null,
    }
  } else {
    const seenView = classifyView(median(ratios))
    view =
      seenView === expected
        ? {
            id: 'view',
            label: 'Camera angle',
            status: 'ok',
            detail: `Filmed ${VIEW_WORDS[seenView]}.`,
            view: seenView,
          }
        : {
            id: 'view',
            label: 'Camera angle',
            status: 'fix',
            detail: `This looks filmed ${VIEW_WORDS[seenView]}. Turn so the phone sees you ${VIEW_WORDS[expected]}.`,
            view: seenView,
          }
  }

  let steady: Internal
  if (feetX.length < MIN_FRAMES || heights.length === 0) {
    steady = unknown('steady', 'Phone still', 'Your feet were not seen long enough to tell.')
  } else {
    const spread = Math.max(
      percentile(feetX, 0.9) - percentile(feetX, 0.1),
      percentile(feetY, 0.9) - percentile(feetY, 0.1),
    )
    const drift = spread / median(heights)
    steady =
      drift <= MAX_FEET_DRIFT
        ? {
            id: 'steady',
            label: 'Phone still',
            status: 'ok',
            detail: 'Your feet stayed put in the frame.',
          }
        : {
            id: 'steady',
            label: 'Phone still',
            status: 'fix',
            detail: `Your feet moved ${percent(drift)} of your height across the frame. Prop the phone on something so it cannot move.`,
          }
  }

  return [view, steady]
}

function visibility(frames: readonly FramingFrame[]): Internal {
  const joints = [
    LANDMARK.LEFT_SHOULDER,
    LANDMARK.RIGHT_SHOULDER,
    LANDMARK.LEFT_HIP,
    LANDMARK.RIGHT_HIP,
    LANDMARK.LEFT_KNEE,
    LANDMARK.RIGHT_KNEE,
    LANDMARK.LEFT_ANKLE,
    LANDMARK.RIGHT_ANKLE,
  ]
  // Per side, keep the better one: the far side is always partly hidden in a side view.
  const scores = frames.map(({ points }) => {
    const pairs: [number, number][] = [
      [joints[0], joints[1]],
      [joints[2], joints[3]],
      [joints[4], joints[5]],
      [joints[6], joints[7]],
    ]
    const best = pairs.map(([a, b]) => Math.max(points[a].visibility, points[b].visibility))
    return best.reduce((sum, value) => sum + value, 0) / best.length
  })
  const mean = scores.reduce((sum, value) => sum + value, 0) / scores.length

  return mean >= MIN_VISIBILITY
    ? {
        id: 'visibility',
        label: 'Light and contrast',
        status: 'ok',
        detail: `Joints seen clearly (${mean.toFixed(2)}).`,
      }
    : {
        id: 'visibility',
        label: 'Light and contrast',
        status: 'fix',
        detail: `Joints were hard to see (${mean.toFixed(2)}). Film in better light, against a plainer background, in fitted clothes.`,
      }
}
