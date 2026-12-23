import type { CheckResult, RepChecks } from '../domain/checks'
import type { Fix } from '../domain/fix'
import type { SetReview } from '../domain/review'
import type { TruthFile } from './clip-file'

/** Lowest points this close, in seconds, are the same rep. */
const SAME_REP_SECONDS = 0.3
/** So that 4.3 - 4.0 still counts as 0.3. */
const ROUNDING_SLACK = 1e-6

type JudgedRep = TruthFile['reps'][number]
type Judged = 'feet' | 'balance' | 'depth' | 'fullStand'
type Verdict = JudgedRep[Judged]

/** What the trainer judges, and the check of the coach that answers it. */
const CHECK_IDS: Record<Judged, string> = {
  feet: 'feet',
  balance: 'balance',
  depth: 'depth',
  fullStand: 'standUp',
}
const JUDGED = Object.keys(CHECK_IDS) as Judged[]

const EXPECTED_STATUS: Record<Exclude<Verdict, 'unsure'>, CheckResult['status']> = {
  ok: 'met',
  fault: 'not-met',
}

type FoundRep = { bottomT: number; checks: RepChecks['checks'] }

/**
 * Where the coach and the trainer disagree, one sentence each. The sentences
 * are also the entries of `knownMistakes`, so they must not change by chance.
 */
export function compare(review: SetReview, truth: TruthFile): string[] {
  const found: FoundRep[] = review.analysis.reps.map((rep, i) => ({
    bottomT: rep.bottomT,
    checks: review.reps[i].checks,
  }))
  const matched = new Set<FoundRep>()

  const perRep = truth.reps.flatMap((judged) => {
    const rep = closest(
      found.filter((candidate) => !matched.has(candidate)),
      judged.bottomT,
    )
    if (!rep) return [`rep at ${seconds(judged.bottomT)}: not found`]
    matched.add(rep)
    return compareRep(rep, judged)
  })

  const extra = found
    .filter((rep) => !matched.has(rep))
    .map((rep) => `extra rep at ${seconds(rep.bottomT)}`)

  return [...perRep, ...extra, ...compareFix(review.fix, truth.fix)]
}

function closest(reps: readonly FoundRep[], t: number): FoundRep | null {
  const distance = (rep: FoundRep) => Math.abs(rep.bottomT - t)
  const near = reps.filter((rep) => distance(rep) <= SAME_REP_SECONDS + ROUNDING_SLACK)
  return near.sort((a, b) => distance(a) - distance(b))[0] ?? null
}

function compareRep(rep: FoundRep, judged: JudgedRep): string[] {
  return JUDGED.flatMap((what) => {
    const verdict = judged[what]
    if (verdict === 'unsure') return []

    const status = rep.checks.find((check) => check.id === CHECK_IDS[what])?.status
    // A check that does not exist yet can only miss faults.
    if (status === undefined && verdict === 'ok') return []
    if (status === EXPECTED_STATUS[verdict]) return []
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
