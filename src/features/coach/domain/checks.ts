import type { RepResult, SetAnalysis } from './analysis'
import type { CameraView } from './framing'
import type { FrameSample } from './types'

/** What a number says: "borderline" is too close to the limit to call either way. */
export type MeasuredStatus = 'met' | 'borderline' | 'not-met'

/**
 * "What a trainer checks", one rep at a time.
 *
 * Neither "borderline" nor "not measured" counts towards the score, in either
 * direction. "Not measured" is not a polite "met": it means the body part was
 * not seen, the camera angle cannot show it, or a check it requires failed.
 */
export type CheckStatus = MeasuredStatus | 'not-measured'

export type CheckResult = {
  id: string
  label: string
  /** What the check asks for, such as "knee 155° or straighter". */
  target: string
  status: CheckStatus
  /** What was measured, ready to show; null when not measured. */
  value: string | null
  /** The number behind `value`, for the fix text; null when not measured. */
  raw: number | null
}

export type RepChecks = {
  rep: number
  checks: CheckResult[]
  met: number
  /** Checks with a clear answer: met or not met. */
  judged: number
  borderline: number
}

/** Everything a check may look at for one rep. */
export type RepContext = {
  rep: RepResult
  set: SetAnalysis
  samples: readonly FrameSample[]
}

export type Measurement = { status: MeasuredStatus; value: string; raw: number }

/** For checks with a single limit and no borderline range. */
export function metWhen(condition: boolean): MeasuredStatus {
  return condition ? 'met' : 'not-met'
}

export type CheckDefinition = {
  id: string
  label: string
  target: string
  /** True when the check only works from the profile's camera view. */
  needsView: boolean
  /**
   * Checks that must not fail for this one to mean anything, by id. When one
   * does, this check is not measured. One that was not seen does not block it.
   */
  requires?: readonly string[]
  /** null when the numbers it needs were not seen. */
  measure: (context: RepContext) => Measurement | null
  /** The single sentence to show when this check is the one to fix. */
  fix: (failures: readonly CheckFailure[], measuredReps: number) => string
}

export type CheckFailure = { rep: number; raw: number }

export type ExerciseProfile = {
  id: string
  name: string
  view: CameraView
  /** In priority order: the first one that needs fixing is the one fix. */
  checks: readonly CheckDefinition[]
}

/** Below this a rep's joints were guessed rather than seen. */
export const MIN_REP_CONFIDENCE = 0.5

const NOT_MEASURED = { status: 'not-measured', value: null, raw: null } as const

export function evaluateRep(
  profile: ExerciseProfile,
  context: RepContext,
  viewConfirmed: boolean,
): RepChecks {
  const seen = context.rep.confidence >= MIN_REP_CONFIDENCE

  const measured = profile.checks.map((definition): CheckResult => {
    const base = { id: definition.id, label: definition.label, target: definition.target }
    const measurable = seen && (!definition.needsView || viewConfirmed)
    const measurement = measurable ? definition.measure(context) : null
    return measurement ? { ...base, ...measurement } : { ...base, ...NOT_MEASURED }
  })
  const failed = new Set(measured.filter((c) => c.status === 'not-met').map((c) => c.id))
  const checks = measured.map((check, i): CheckResult => {
    const blocked = profile.checks[i].requires?.some((id) => failed.has(id))
    return blocked ? { ...check, ...NOT_MEASURED } : check
  })
  const count = (status: CheckStatus) => checks.filter((check) => check.status === status).length
  const met = count('met')

  return {
    rep: context.rep.index,
    checks,
    met,
    judged: met + count('not-met'),
    borderline: count('borderline'),
  }
}

/**
 * Met ÷ judged, out of 100. Only for the shareable image: in the app the
 * count ("2 of 3 met") is shown instead. null when nothing had a clear answer,
 * because 0 would claim every check failed.
 */
export function repScore(rep: RepChecks): number | null {
  if (rep.judged === 0) return null
  return Math.round((rep.met / rep.judged) * 100)
}

/** The sample closest in time to `t`. */
export function sampleAt(samples: readonly FrameSample[], t: number): FrameSample | null {
  let best: FrameSample | null = null
  for (const sample of samples) {
    if (!best || Math.abs(sample.t - t) < Math.abs(best.t - t)) best = sample
  }
  return best
}
