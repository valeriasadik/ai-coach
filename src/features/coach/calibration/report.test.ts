import { describe, expect, it } from 'vitest'
import type { SetReview } from '../domain/review'
import type { TruthFile } from './clip-file'
import { reportClip } from './report'

const REVIEW = {
  analysis: { reps: [{ bottomT: 4.1 }, { bottomT: 9 }] },
  reps: [
    { checks: [{ id: 'depth', status: 'not-met', value: 'Hip above knee height', raw: 0.059 }] },
    { checks: [] },
  ],
  fix: { kind: 'fix', checkId: 'depth', text: 'Go a little lower.' },
} as unknown as SetReview

const TRUTH: TruthFile = {
  version: 1,
  clip: 'bad-squat',
  judgedBy: 'claude',
  confirmed: false,
  set: { start: 0, end: 10 },
  fix: 'balance',
  reps: [
    { bottomT: 4, depth: 'ok', balance: 'unsure', feet: 'fault', fullStand: 'unsure', note: '' },
    { bottomT: 6, depth: 'ok', balance: 'ok', feet: 'ok', fullStand: 'ok', note: '' },
  ],
  knownMistakes: [],
}

describe('reportClip', () => {
  const lines = reportClip(REVIEW, TRUTH).split('\n')

  it('puts the measure between both verdicts and marks a disagreement', () => {
    const depth = lines.find((line) => line.includes('depth'))
    expect(depth).toMatch(/4\.0 s +depth +0\.059 +Hip above knee height +fault +ok +≠$/)
  })

  it('does not mark what the trainer was unsure of', () => {
    expect(lines.find((line) => line.includes('fullStand'))).toMatch(/unsure$/)
  })

  it('marks a check that does not exist yet only when it misses a fault', () => {
    expect(lines.find((line) => line.includes('feet'))).toMatch(/no check yet +fault +≠$/)
    const marks = lines.filter((line) => line.endsWith('≠'))
    // Two on the first rep, one rep not found and one made up. The fix is the fifth.
    expect(marks).toHaveLength(4)
  })

  it('lists reps that only one of them saw', () => {
    expect(lines.find((line) => line.startsWith('6.0 s'))).toMatch(/not found +≠$/)
    expect(lines.find((line) => line.startsWith('9.0 s'))).toMatch(/extra +≠$/)
  })

  it('says how many disagreements there are and both fixes', () => {
    expect(lines[0]).toContain('bad-squat — 5 disagreements')
    expect(lines.at(-1)).toBe("trainer's fix: balance · coach: Go a little lower.")
  })
})
