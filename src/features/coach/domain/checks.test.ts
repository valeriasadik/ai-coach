import { describe, expect, it } from 'vitest'
import type { RepResult } from './analysis'
import {
  evaluateRep,
  repScore,
  type CheckDefinition,
  type CheckStatus,
  type ExerciseProfile,
  type RepContext,
} from './checks'
import { chooseFix } from './fix'

/** A check that always gives the same answer; null is "not measured". */
function check(id: string, status: Exclude<CheckStatus, 'not-measured'> | null): CheckDefinition {
  return {
    id,
    label: id,
    target: '',
    needsView: false,
    measure: () => (status ? { status, value: '23°', raw: 23 } : null),
    fix: (failures, measured) => `${id}: ${failures.length} of ${measured}`,
  }
}

function profile(...checks: CheckDefinition[]): ExerciseProfile {
  return { id: 'test', name: 'Test', view: 'side', checks }
}

function evaluate(exercise: ExerciseProfile, index = 1) {
  const rep = { index, confidence: 1 } as RepResult
  return evaluateRep(exercise, { rep, samples: [] } as unknown as RepContext, true)
}

describe('a check that requires another one', () => {
  const depth = { ...check('depth', 'not-met'), requires: ['feet'] }
  const statusWith = (feet: CheckDefinition) =>
    evaluate(profile(depth, feet)).checks.find(({ id }) => id === 'depth')?.status

  it('is not measured when that one fails, in any order', () => {
    const rep = evaluate(profile(depth, check('feet', 'not-met')))

    expect(rep.checks[0]).toMatchObject({ status: 'not-measured', value: null, raw: null })
    expect(rep).toMatchObject({ met: 0, judged: 1 })
  })

  it('is measured when that one is met, borderline or could not be seen', () => {
    expect(statusWith(check('feet', 'met'))).toBe('not-met')
    expect(statusWith(check('feet', 'borderline'))).toBe('not-met')
    expect(statusWith(check('feet', null))).toBe('not-met')
  })
})

describe('a borderline check', () => {
  it('keeps its number, and counts neither as met nor as failed', () => {
    const rep = evaluate(profile(check('a', 'met'), check('b', 'borderline'), check('c', null)))

    expect(rep.checks[1]).toMatchObject({ status: 'borderline', value: '23°', raw: 23 })
    expect(rep).toMatchObject({ met: 1, judged: 1, borderline: 1 })
    expect(repScore(rep)).toBe(100)
  })

  it('gives no score when nothing was clear', () => {
    expect(repScore(evaluate(profile(check('a', 'borderline'))))).toBeNull()
  })

  it('is never the reason for the fix', () => {
    const exercise = profile(check('a', 'borderline'), check('b', 'met'))
    const fix = chooseFix(exercise, [evaluate(exercise)])

    expect(fix.kind).toBe('none')
    expect(fix.text).not.toMatch(/every check/)
  })

  it('counts as a measured rep when others failed: 1 fault and 5 borderline is 1 of 6', () => {
    const border = profile(check('a', 'borderline'))
    const fault = profile(check('a', 'not-met'))
    const five = [2, 3, 4, 5, 6].map((index) => evaluate(border, index))

    expect(chooseFix(fault, [evaluate(fault), ...five]).kind).toBe('none')
    expect(chooseFix(fault, [evaluate(fault), five[0], five[1]])).toMatchObject({
      text: 'a: 1 of 3',
    })
  })
})
