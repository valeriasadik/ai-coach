import type { RepResult, SetAnalysis } from './analysis'
import type { CameraView } from './framing'
import type { FrameSample } from './types'

/**
 * "What a trainer checks", one rep at a time.
 *
 * Three states, on purpose. "Not measured" is not a polite "met": it means the
 * body part was not seen, or the camera angle cannot show it, and it never
 * counts towards the score in either direction.
 */
export type CheckStatus = 'met' | 'not-met' | 'not-measured'

export type CheckResult = {
  id: string
  label: string
  /** What the check asks for, such as "at least 2 s". */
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
  measured: number
}

/** Everything a check may look at for one rep. */
export type RepContext = {
  rep: RepResult
  set: SetAnalysis
  samples: readonly FrameSample[]
}

export type Measurement = { met: boolean; value: string; raw: number }

export type CheckDefinition = {
  id: string
  label: string
  target: string
  /** True when the check only works from the profile's camera view. */
  needsView: boolean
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

export function evaluateRep(
  profile: ExerciseProfile,
  context: RepContext,
  viewConfirmed: boolean,
): RepChecks {
  const seen = context.rep.confidence >= MIN_REP_CONFIDENCE

  const checks = profile.checks.map((definition): CheckResult => {
    const base = { id: definition.id, label: definition.label, target: definition.target }
    const measurable = seen && (!definition.needsView || viewConfirmed)
    const measurement = measurable ? definition.measure(context) : null
    if (!measurement) return { ...base, status: 'not-measured', value: null, raw: null }
    return {
      ...base,
      status: measurement.met ? 'met' : 'not-met',
      value: measurement.value,
      raw: measurement.raw,
    }
  })

  return {
    rep: context.rep.index,
    checks,
    met: checks.filter((check) => check.status === 'met').length,
    measured: checks.filter((check) => check.status !== 'not-measured').length,
  }
}

/**
 * Met ÷ measured, out of 100. Only for the shareable image: in the app the
 * count ("4 of 5 checks met") is shown instead. null when nothing was measured,
 * because 0 would claim every check failed.
 */
export function repScore(rep: RepChecks): number | null {
  if (rep.measured === 0) return null
  return Math.round((rep.met / rep.measured) * 100)
}

/** The sample closest in time to `t`. */
export function sampleAt(samples: readonly FrameSample[], t: number): FrameSample | null {
  let best: FrameSample | null = null
  for (const sample of samples) {
    if (!best || Math.abs(sample.t - t) < Math.abs(best.t - t)) best = sample
  }
  return best
}
