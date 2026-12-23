import type { CheckResult, RepChecks } from '../domain/checks'
import type { Fix } from '../domain/fix'
import type { SetReview } from '../domain/review'
import type { TruthFile } from './clip-file'

/** Lowest points this close, in seconds, are the same rep. */
const SAME_REP_SECONDS = 0.3
/** So that 4.3 - 4.0 still counts as 0.3. */
const ROUNDING_SLACK = 1e-6

type JudgedRep = TruthFile['reps'][number]
export type Judged = 'feet' | 'balance' | 'depth' | 'fullStand'
type Verdict = JudgedRep[Judged]

/** What the trainer judges, and the check of the coach that answers it. */
export const CHECK_IDS: Record<Judged, string> = {
  feet: 'feet',
  balance: 'balance',
  depth: 'depth',
  fullStand: 'standUp',
}
export const JUDGED = Object.keys(CHECK_IDS) as Judged[]

const EXPECTED_STATUS: Record<Exclude<Verdict, 'unsure'>, CheckResult['status']> = {
  ok: 'met',
  fault: 'not-met',
}

export type FoundRep = { bottomT: number; checks: RepChecks['checks'] }
export type PairedReps = {
  /** Every judged rep, with the one the coach found, if any. */
  pairs: { judged: JudgedRep; found: FoundRep | null }[]
  /** Reps the coach found that the trainer did not see. */
  extra: FoundRep[]
}

export function pairReps(review: SetReview, truth: TruthFile): PairedReps {
  const found: FoundRep[] = review.analysis.reps.map((rep, i) => ({
    bottomT: rep.bottomT,
    checks: review.reps[i].checks,
  }))
  const matched = new Set<FoundRep>()

  const pairs = truth.reps.map((judged) => {
    const free = found.filter((candidate) => !matched.has(candidate))
    const rep = closest(free, judged.bottomT)
    if (rep) matched.add(rep)
    return { judged, found: rep }
  })
  return { pairs, extra: found.filter((rep) => !matched.has(rep)) }
}

/**
 * Where the coach and the trainer disagree, one sentence each. The sentences
 * are also the entries of `knownMistakes`, so they must not change by chance.
 */
export function compare(review: SetReview, truth: TruthFile): string[] {
  const { pairs, extra } = pairReps(review, truth)

  const perRep = pairs.flatMap(({ judged, found }) =>
    found ? compareRep(found, judged) : [`rep at ${seconds(judged.bottomT)}: not found`],
  )
  const madeUp = extra.map((rep) => `extra rep at ${seconds(rep.bottomT)}`)

  return [...perRep, ...madeUp, ...compareFix(review.fix, truth.fix)]
}

function closest(reps: readonly FoundRep[], t: number): FoundRep | null {
  const distance = (rep: FoundRep) => Math.abs(rep.bottomT - t)
  const near = reps.filter((rep) => distance(rep) <= SAME_REP_SECONDS + ROUNDING_SLACK)
  return near.sort((a, b) => distance(a) - distance(b))[0] ?? null
}

/** `status` is undefined when the coach has no such check yet. */
export function disagree(status: CheckResult['status'] | undefined, verdict: Verdict): boolean {
  if (verdict === 'unsure') return false
  // A check that does not exist yet can only miss faults.
  if (status === undefined) return verdict === 'fault'
  return status !== EXPECTED_STATUS[verdict]
}

function compareRep(rep: FoundRep, judged: JudgedRep): string[] {
  return JUDGED.flatMap((what) => {
    const verdict = judged[what]
    const status = rep.checks.find((check) => check.id === CHECK_IDS[what])?.status
    if (!disagree(status, verdict)) return []
    return [
      `rep at ${seconds(judged.bottomT)}: ${what} is ${verdict}, coach says ${status ?? 'nothing'}`,
    ]
  })
}

function compareFix(fix: Fix | null, expected: TruthFile['fix']): string[] {
  if (expected === 'unsure') return []
  const said = fixName(fix)
  return said === expected ? [] : [`fix is ${expected}, coach says ${said}`]
}

/** The coach's fix in the trainer's words. */
function fixName(fix: Fix | null): string {
  if (!fix) return 'nothing'
  if (fix.kind !== 'fix') return fix.kind
  return JUDGED.find((what) => CHECK_IDS[what] === fix.checkId) ?? fix.checkId
}

function seconds(t: number): string {
  return `${t.toFixed(1)} s`
}
