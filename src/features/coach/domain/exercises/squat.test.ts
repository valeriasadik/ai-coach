import { describe, expect, it } from 'vitest'
import type { CheckStatus, RepContext } from '../checks'
import type { FrameSample } from '../types'
import { SQUAT } from './squat'

const BOTTOM_T = 2
const END_T = 3

type Rep = {
  /** Trunk and shin lean at the bottom. */
  leans?: [number, number]
  thighAngle?: number
  straightest?: number
  ankleGaps?: [number, number, number]
}

/** One rep: the bottom, and standing again after it. */
function context({
  thighAngle = 10,
  straightest = 175,
  leans: [trunkLean, shinLean] = [60, 30],
  ankleGaps = [0.1, 0.1, 0.1],
}: Rep): RepContext {
  const sample = (t: number, values: Partial<FrameSample>) => ({
    t,
    hipY: 0.5,
    thighAngle: 80,
    ankleGap: 0.1,
    shinLean: 0,
    kneeAngle: 90,
    trunkLean: 20,
    confidence: 1,
    ...values,
  })
  const samples = [
    sample(BOTTOM_T - 0.1, { ankleGap: ankleGaps[0] }),
    sample(BOTTOM_T, { thighAngle, trunkLean, shinLean, ankleGap: ankleGaps[1] }),
    sample(BOTTOM_T + 0.1, { ankleGap: ankleGaps[2] }),
    sample(END_T, { kneeAngle: straightest }),
  ]
  return { rep: { bottomT: BOTTOM_T, endT: END_T }, samples } as unknown as RepContext
}

function measure(id: string, rep: Rep) {
  const check = SQUAT.checks.find((candidate) => candidate.id === id)
  if (!check) throw new Error(`no check called ${id}`)
  return check.measure(context(rep))
}

describe('feet', () => {
  it.each<[number, CheckStatus]>([
    [0.2, 'met'],
    [0.4, 'met'],
    [0.41, 'not-met'],
    [1.45, 'not-met'],
  ])('with the ankles %d shins apart is %s', (gap, status) => {
    expect(measure('feet', { ankleGaps: [gap, gap, gap] })?.status).toBe(status)
  })

  it('is not fooled by one odd frame, or by one where the far foot was hidden', () => {
    expect(measure('feet', { ankleGaps: [0.1, 0.9, 0.1] })?.status).toBe('met')
    expect(measure('feet', { ankleGaps: [0.7, Number.NaN, 0.7] })?.status).toBe('not-met')
  })

  it('is not measured when the far foot was never seen', () => {
    const { NaN: hidden } = Number
    expect(measure('feet', { ankleGaps: [hidden, hidden, hidden] })).toBeNull()
  })
})

describe('balance', () => {
  it.each<[number, number, CheckStatus]>([
    [60, 30, 'met'],
    [67, 24.1, 'met'],
    [68, 25, 'borderline'],
    [70, 25, 'borderline'],
    [70.2, 25, 'not-met'],
    [84, 31, 'not-met'],
  ])('with the trunk at %d° and the shin at %d° is %s', (trunk, shin, status) => {
    expect(measure('balance', { leans: [trunk, shin] })?.status).toBe(status)
  })

  it('never calls an upright trunk a fault', () => {
    expect(measure('balance', { leans: [5, 46] })).toMatchObject({
      status: 'met',
      value: 'Trunk 41° less forward than shin',
    })
  })

  it('shows the difference', () => {
    expect(measure('balance', { leans: [60, 30] })?.value).toBe('Trunk 30° more forward than shin')
    expect(measure('balance', { leans: [40, 40.2] })?.value).toBe('Trunk in line with shin')
  })

  it('is not measured when a lean is missing', () => {
    expect(measure('balance', { leans: [60, Number.NaN] })).toBeNull()
  })
})

describe('depth', () => {
  it.each<[number, CheckStatus]>([
    [-5, 'met'],
    [18.5, 'met'],
    [20, 'borderline'],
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
