// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SetAnalysis } from '../domain/analysis'
import { explainSet, explanationsLeft, payloadKey } from './explain-client'

const analysis = {
  reps: [
    { index: 1, depthRatio: 1, speedRatio: 1, kneeAngle: 70 },
    { index: 2, depthRatio: 0.95, speedRatio: 0.85, kneeAngle: 74 },
  ],
  deepestRep: 1,
  fastestRep: 1,
  meanConfidence: 0.9,
} as unknown as SetAnalysis

describe('explainSet', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    localStorage.clear()
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ text: 'Solid set.' }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('asks once and answers the same set again from the cache', async () => {
    expect(await explainSet(analysis)).toBe('Solid set.')
    expect(await explainSet(analysis)).toBe('Solid set.')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    // Only the paid request counts towards the daily limit.
    expect(explanationsLeft()).toBe(9)
  })

  it('sends numbers only', async () => {
    await explainSet(analysis)
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(Object.keys(body.reps[0])).toEqual(['index', 'depthRatio', 'speedRatio', 'kneeAngle'])
  })
})

describe('payloadKey', () => {
  it('is stable and differs for different sets', () => {
    expect(payloadKey('a')).toBe(payloadKey('a'))
    expect(payloadKey('a')).not.toBe(payloadKey('b'))
  })
})
