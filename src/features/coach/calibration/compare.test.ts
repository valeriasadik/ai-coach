import { describe, expect, it } from 'vitest'
import type { CheckStatus } from '../domain/checks'
import type { SetReview } from '../domain/review'
import type { TruthFile } from './clip-file'
import { compare } from './compare'

type Statuses = Record<string, CheckStatus>

/** Only what `compare` reads: when each rep was lowest, its checks and the fix. */
function review(reps: { bottomT: number; checks?: Statuses }[], fix: string | null): SetReview {
  return {
    analysis: { reps: reps.map(({ bottomT }) => ({ bottomT })) },
    reps: reps.map(({ checks = {} }) => ({
      checks: Object.entries(checks).map(([id, status]) => ({ id, status })),
    })),
    fix: fix ? { kind: 'fix', checkId: fix, text: '' } : { kind: 'none', text: '' },
  } as unknown as SetReview
}

const UNSURE = { depth: 'unsure', balance: 'unsure', feet: 'unsure', fullStand: 'unsure' } as const

function truth(
  reps: ({ bottomT: number } & Partial<TruthFile['reps'][number]>)[],
  fix: TruthFile['fix'] = 'unsure',
): TruthFile {
  return {
    version: 1,
    clip: 'clip',
    judgedBy: 'test',
    confirmed: true,
    set: { start: 0, end: 10 },
    fix,
    reps: reps.map((rep) => ({ ...UNSURE, note: '', ...rep })),
    knownMistakes: [],
  }
}

describe('compare', () => {
  it('says nothing when they agree', () => {
    const coach = review([{ bottomT: 4.2, checks: { depth: 'not-met', standUp: 'met' } }], 'depth')
    expect(
      compare(coach, truth([{ bottomT: 4, depth: 'fault', fullStand: 'ok' }], 'depth')),
    ).toEqual([])
  })

  it('reports a rep the coach did not find, and one it made up', () => {
    expect(compare(review([{ bottomT: 9 }], null), truth([{ bottomT: 4 }]))).toEqual([
      'rep at 4.0 s: not found',
      'extra rep at 9.0 s',
    ])
  })

  it('pairs reps up to 0.3 s apart, and each one only once', () => {
    const judged = truth([{ bottomT: 4 }, { bottomT: 4.5 }])
    expect(compare(review([{ bottomT: 4.3 }], null), judged)).toEqual(['rep at 4.5 s: not found'])
    expect(compare(review([{ bottomT: 4.3 }, { bottomT: 4.6 }], null), judged)).toEqual([])
  })

  it('reports a borderline answer to a clear judgement, but not to an unsure one', () => {
    const coach = review([{ bottomT: 4, checks: { depth: 'borderline' } }], null)
    expect(compare(coach, truth([{ bottomT: 4, depth: 'ok' }]))).toEqual([
      'rep at 4.0 s: depth is ok, coach says borderline',
    ])
    expect(compare(coach, truth([{ bottomT: 4, depth: 'fault' }]))).toEqual([
      'rep at 4.0 s: depth is fault, coach says borderline',
    ])
    expect(compare(coach, truth([{ bottomT: 4 }]))).toEqual([])
  })

  it('reports a check that disagrees, and one that could not measure a judged rep', () => {
    const coach = review([{ bottomT: 4, checks: { depth: 'met', standUp: 'not-measured' } }], null)
    expect(compare(coach, truth([{ bottomT: 4, depth: 'fault', fullStand: 'ok' }]))).toEqual([
      'rep at 4.0 s: depth is fault, coach says met',
      'rep at 4.0 s: fullStand is ok, coach says not-measured',
    ])
  })

  it('never tests what the trainer was unsure of', () => {
    const coach = review([{ bottomT: 4, checks: { depth: 'not-met' } }], 'depth')
    expect(compare(coach, truth([{ bottomT: 4 }]))).toEqual([])
  })

  it('counts a check that does not exist yet only when it misses a fault', () => {
    const coach = review([{ bottomT: 4 }], null)
    expect(compare(coach, truth([{ bottomT: 4, feet: 'fault', balance: 'ok' }]))).toEqual([
      'rep at 4.0 s: feet is fault, coach says nothing',
    ])
  })

  it('reports another fix, in the same words the trainer uses', () => {
    expect(compare(review([], 'standUp'), truth([], 'feet'))).toEqual([
      'fix is feet, coach says fullStand',
    ])
    expect(compare(review([], null), truth([], 'none'))).toEqual([])
  })
})
