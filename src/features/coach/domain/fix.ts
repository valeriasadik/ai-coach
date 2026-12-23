import type { CheckFailure, ExerciseProfile, RepChecks } from './checks'

export type Fix =
  | { kind: 'fix'; checkId: string; text: string }
  | { kind: 'none'; text: string }
  | { kind: 'unmeasured'; text: string }

/** A check must fail in at least this share of its measured reps to be the fix. */
const FAILING_SHARE = 1 / 3

/**
 * The one thing to change. Rules, not a model: walk the checks in the
 * profile's priority order and pick the first that failed often enough to be
 * a pattern rather than one odd rep.
 */
export function chooseFix(profile: ExerciseProfile, reps: readonly RepChecks[]): Fix {
  let anyMeasured = false
  let allMet = true

  for (const definition of profile.checks) {
    const results = reps.flatMap((rep) => {
      const check = rep.checks.find((c) => c.id === definition.id)
      return check ? [{ rep: rep.rep, check }] : []
    })
    const measured = results.filter(({ check }) => check.status !== 'not-measured')
    if (measured.length === 0) continue
    anyMeasured = true
    if (measured.some(({ check }) => check.status !== 'met')) allMet = false

    const failures: CheckFailure[] = measured
      .filter(({ check }) => check.status === 'not-met')
      .map(({ rep, check }) => ({ rep, raw: check.raw as number }))

    if (failures.length > 0 && failures.length >= Math.ceil(measured.length * FAILING_SHARE)) {
      return {
        kind: 'fix',
        checkId: definition.id,
        text: definition.fix(failures, measured.length),
      }
    }
  }

  return anyMeasured
    ? {
        kind: 'none',
        text: allMet
          ? 'Nothing to fix in this set: every check that could be measured was met.'
          : 'Nothing to fix in this set: no check was missed often enough to be a habit.',
      }
    : {
        kind: 'unmeasured',
        text: 'Nothing could be measured reliably. Fix the set-up above and film again.',
      }
}
