import { describe, expect, it } from 'vitest'
import { analyseSet } from './analysis'
import type { FrameSample } from './types'

/**
 * A set where each repetition can have its own depth and its own tempo.
 *
 * `depths` is how far the hip travels on each rep; `durations` is how long
 * each rep takes. A longer rep at the same depth is a slower rep, which is
 * what fatigue looks like.
 */
function set({
  depths,
  durations,
  base = 0.3,
  confidence = 0.95,
  step = 0.05,
}: {
  depths: number[]
  durations?: number[]
  base?: number
  confidence?: number
  step?: number
}): FrameSample[] {
  const times = durations ?? depths.map(() => 3)
  const samples: FrameSample[] = []
  let t = 0

  // A second of standing still, so the first rep has a top to start from.
  for (; t < 1; t += step) {
    samples.push({
      t: Number(t.toFixed(2)),
      hipY: base,
      thighAngle: 20,
      ankleGap: 0.1,
      shinLean: 25,
      kneeAngle: 175,
      trunkLean: 8,
      confidence,
    })
  }

  depths.forEach((depth, i) => {
    const duration = times[i]
    const end = t + duration

    for (; t < end; t += step) {
      const phase = ((t - (end - duration)) / duration) * 2 * Math.PI
      samples.push({
        t: Number(t.toFixed(2)),
        hipY: base + (depth * (1 - Math.cos(phase))) / 2,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 175 - (90 * (1 - Math.cos(phase))) / 2,
        trunkLean: 12,
        confidence,
      })
    }
  })

  for (const _ of [0, 1]) {
    void _
    for (let k = 0; k < 20; k++, t += step) {
      samples.push({
        t: Number(t.toFixed(2)),
        hipY: base,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 175,
        trunkLean: 8,
        confidence,
      })
    }
  }

  return samples
}

describe('analyseSet', () => {
  it('reports nothing useful for an empty clip', () => {
    const result = analyseSet([])

    expect(result.reps).toEqual([])
    expect(result.deepestRep).toBeNull()
    expect(result.advice).not.toBeNull()
  })

  it('finds every repetition in the set', () => {
    const result = analyseSet(set({ depths: [0.25, 0.25, 0.25] }))
    expect(result.reps).toHaveLength(3)
  })

  it('gives the deepest repetition a depth ratio of 1', () => {
    const result = analyseSet(set({ depths: [0.25, 0.25, 0.25] }))
    const deepest = result.reps.find((r) => r.index === result.deepestRep)

    expect(deepest?.depthRatio).toBeCloseTo(1, 2)
  })

  it('measures a shallower repetition against the best one', () => {
    // The third rep only goes 70% as deep.
    const result = analyseSet(set({ depths: [0.3, 0.3, 0.21] }))
    const third = result.reps[2]

    expect(result.reps).toHaveLength(3)
    expect(third.depthRatio).toBeLessThan(0.85)
    expect(third.depthRatio).toBeGreaterThan(0.55)
  })

  it('gives the fastest repetition a speed ratio of 1', () => {
    const result = analyseSet(set({ depths: [0.25, 0.25], durations: [2, 2] }))
    const fastest = result.reps.find((r) => r.index === result.fastestRep)

    expect(fastest?.speedRatio).toBeCloseTo(1, 2)
  })

  it('detects a repetition that got slower', () => {
    // Same depth, but the third takes twice as long: fatigue.
    const result = analyseSet(set({ depths: [0.25, 0.25, 0.25], durations: [2, 2, 4] }))

    expect(result.reps).toHaveLength(3)
    expect(result.reps[2].speedRatio).toBeLessThan(0.8)
    expect(result.fastestRep).not.toBe(3)
  })

  it('does not trust a clip it could barely see, and says so', () => {
    const result = analyseSet(set({ depths: [0.25, 0.25], confidence: 0.3 }))

    expect(result.trustworthy).toBe(false)
    expect(result.advice).toContain('guessed')
  })

  it('has nothing to say about a clip it saw clearly', () => {
    const result = analyseSet(set({ depths: [0.25, 0.25] }))

    expect(result.trustworthy).toBe(true)
    expect(result.advice).toBeNull()
  })

  it('tells you when it found no repetitions at all', () => {
    const standing: FrameSample[] = []
    for (let t = 0; t < 8; t += 0.05) {
      standing.push({
        t: Number(t.toFixed(2)),
        hipY: 0.35,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 175,
        trunkLean: 12,
        confidence: 0.95,
      })
    }

    const result = analyseSet(standing)

    expect(result.reps).toEqual([])
    expect(result.advice).toContain('No repetitions found')
  })

  it('compares within the clip, so framing does not change the ratios', () => {
    const far = analyseSet(set({ depths: [0.12, 0.12, 0.084], base: 0.4 }))
    const close = analyseSet(set({ depths: [0.4, 0.4, 0.28], base: 0.15 }))

    expect(far.reps).toHaveLength(3)
    expect(close.reps).toHaveLength(3)
    expect(far.reps[2].depthRatio).toBeCloseTo(close.reps[2].depthRatio, 1)
  })
})
