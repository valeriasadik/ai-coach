import { clipLeg, inFrame, LANDMARK, seen, type Leg } from './landmarks'
import { median, percentile } from './stats'
import type { FramingFrame } from './types'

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

type Span = { startT: number; endT: number }

export type FramingContext = {
  /** The leg the clip is measured on. Without it, the best seen in these frames. */
  leg?: Leg
  /** Where the reps are, so that a step between them is not taken for a moving phone. */
  reps?: readonly Span[]
}

const NOSE = 0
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
/** Feet drift within a rep (as a share of body height) above which the phone moved. */
const MAX_FEET_DRIFT = 0.06
const MIN_VISIBILITY = 0.7
/** Fewer frames than this and nothing can be judged. */
const MIN_FRAMES = 5

const VIEW_WORDS: Record<CameraView, string> = {
  side: 'from the side',
  angled: 'at an angle',
  front: 'from the front',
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
  { leg = clipLeg(frames), reps = [] }: FramingContext = {},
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
    wholeBody(frames, leg),
    distance(frames, leg),
    cameraAngle(frames, size, expected),
    steady(frames, size, leg, reps),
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

function wholeBody(frames: readonly FramingFrame[], leg: Leg): Internal {
  let complete = 0
  let headCut = 0
  let feetCut = 0

  for (const { points } of frames) {
    const head = points[NOSE]
    const ankle = points[leg.ankle]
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

function distance(frames: readonly FramingFrame[], leg: Leg): Internal {
  const fills: number[] = []
  for (const { points } of frames) {
    const head = points[NOSE]
    const ankle = points[leg.ankle]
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

function cameraAngle(
  frames: readonly FramingFrame[],
  size: FrameSize,
  expected: CameraView,
): Internal {
  const ratios: number[] = []
  for (const { points } of frames) {
    const ls = points[LANDMARK.LEFT_SHOULDER]
    const rs = points[LANDMARK.RIGHT_SHOULDER]
    const lh = points[LANDMARK.LEFT_HIP]
    const rh = points[LANDMARK.RIGHT_HIP]
    if (!seen(ls) || !seen(rs) || !seen(lh) || !seen(rh)) continue

    // Pixels, not fractions: on a portrait clip x and y fractions differ in scale.
    const shoulderWidth = Math.hypot((ls.x - rs.x) * size.width, (ls.y - rs.y) * size.height)
    const torso = Math.hypot(
      ((ls.x + rs.x - lh.x - rh.x) / 2) * size.width,
      ((ls.y + rs.y - lh.y - rh.y) / 2) * size.height,
    )
    if (torso > 0) ratios.push(shoulderWidth / torso)
  }

  const id = 'view'
  const label = 'Camera angle'
  if (ratios.length === 0) {
    return { ...unknown(id, label, 'Shoulders and hips were not seen clearly.'), view: null }
  }

  const view = classifyView(median(ratios))
  if (view === expected) {
    return { id, label, status: 'ok', detail: `Filmed ${VIEW_WORDS[view]}.`, view }
  }
  return {
    id,
    label,
    status: 'fix',
    detail: `This looks filmed ${VIEW_WORDS[view]}. Turn so the phone sees you ${VIEW_WORDS[expected]}.`,
    view,
  }
}

/**
 * Feet stay on the floor during a rep, so if they move across the frame, the
 * phone did. Between reps people step, so each rep is judged on its own and the
 * typical one decides. A clip without reps is judged as a whole.
 */
function steady(
  frames: readonly FramingFrame[],
  size: FrameSize,
  leg: Leg,
  reps: readonly Span[],
): Internal {
  const id = 'steady'
  const label = 'Phone still'
  const spans =
    reps.length === 0
      ? [frames]
      : reps.map(({ startT, endT }) => frames.filter(({ t }) => t >= startT && t <= endT))
  const drifts = spans.map((span) => feetSpread(span, size, leg)).filter((d) => d !== null)
  const height = bodyHeight(frames, size, leg)
  if (drifts.length === 0 || height === null) {
    return unknown(id, label, 'Your feet were not seen long enough to tell.')
  }

  const drift = median(drifts) / height
  if (drift <= MAX_FEET_DRIFT) {
    return { id, label, status: 'ok', detail: 'Your feet stayed put in the frame.' }
  }
  return {
    id,
    label,
    status: 'fix',
    detail: `Your feet moved ${percent(drift)} of your height across the frame. Prop the phone on something so it cannot move.`,
  }
}

/** How far the near foot moves in these frames, in pixels; null when it was hardly seen. */
function feetSpread(frames: readonly FramingFrame[], size: FrameSize, leg: Leg): number | null {
  const ankles = frames
    .map(({ points }) => points[leg.ankle])
    .filter((ankle) => seen(ankle) && inFrame(ankle))
  if (ankles.length < MIN_FRAMES) return null

  const spread = (values: number[]) => percentile(values, 0.9) - percentile(values, 0.1)
  return Math.max(
    spread(ankles.map(({ x }) => x * size.width)),
    spread(ankles.map(({ y }) => y * size.height)),
  )
}

/** Typical height of the body in the frame, in pixels; null when never seen whole. */
function bodyHeight(frames: readonly FramingFrame[], size: FrameSize, leg: Leg): number | null {
  const heights = frames.flatMap(({ points }) => {
    const head = points[NOSE]
    const ankle = points[leg.ankle]
    if (!seen(head) || !seen(ankle) || !inFrame(ankle)) return []
    return [(ankle.y - head.y) * size.height * NOSE_TO_ANKLE_TO_HEIGHT]
  })
  return heights.length > 0 ? median(heights) : null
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
