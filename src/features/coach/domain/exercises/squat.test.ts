import { describe, expect, it } from 'vitest'
import type { CheckStatus, RepContext } from '../checks'
import type { FrameSample } from '../types'
import { SQUAT } from './squat'

const BOTTOM_T = 2
const END_T = 3

type Rep = { thighAngle?: number; straightest?: number }

/** One rep: the bottom, and standing again after it. */
function context({ thighAngle = 10, straightest = 175 }: Rep): RepContext {
  const sample = (t: number, values: Partial<FrameSample>) => ({
    t,
    hipY: 0.5,
    thighAngle: 80,
    kneeAngle: 90,
    trunkLean: 20,
    confidence: 1,
    ...values,
  })
  const samples = [
    sample(BOTTOM_T - 0.1, {}),
    sample(BOTTOM_T, { thighAngle }),
    sample(BOTTOM_T + 0.1, {}),
    sample(END_T, { kneeAngle: straightest }),
  ]
  return { rep: { bottomT: BOTTOM_T, endT: END_T }, samples } as unknown as RepContext
}

function measure(id: string, rep: Rep) {
  const check = SQUAT.checks.find((candidate) => candidate.id === id)
  if (!check) throw new Error(`no check called ${id}`)
  return check.measure(context(rep))
}

describe('depth', () => {
  it.each<[number, CheckStatus]>([
    [-5, 'met'],
    [17.9, 'met'],
    [18, 'borderline'],
    [23, 'borderline'],
    [26, 'borderline'],
    [26.1, 'not-met'],
    [58, 'not-met'],
  ])('with the thigh at %d° is %s', (thighAngle, status) => {
    expect(measure('depth', { thighAngle })?.status).toBe(status)
  })

  it('says which way the thigh points', () => {
    expect(measure('depth', { thighAngle: 23.2 })?.value).toBe('Thigh 23° above level')
    expect(measure('depth', { thighAngle: 0.3 })?.value).toBe('Thigh level')
    expect(measure('depth', { thighAngle: -5 })?.value).toBe('Thigh 5° below level')
  })

  it('is not measured when the thigh was not seen', () => {
    expect(measure('depth', { thighAngle: Number.NaN })).toBeNull()
  })
})

describe('standUp', () => {
  // A straight leg reads 156° to 161° in one of the real clips.
  it.each<[number, CheckStatus]>([
    [176, 'met'],
    [155.9, 'met'],
    [154, 'not-met'],
  ])('with the knee at %d° is %s', (straightest, status) => {
    expect(measure('standUp', { straightest })?.status).toBe(status)
  })
})
