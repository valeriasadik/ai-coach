import { describe, expect, it } from 'vitest'
import type { RepResult, SetAnalysis } from './analysis'
import { degrees, leanedMore, percent, seconds, verdict } from './rep-summary'

function rep(index: number, depthRatio: number, speedRatio: number, trunkLean = 30): RepResult {
  return {
    index,
    startT: index - 1,
    bottomT: index,
    endT: index + 1,
    travel: 0.2,
    depthRatio,
    riseSpeed: 0.5,
    speedRatio,
    kneeAngle: 70,
    trunkLean,
    descentSeconds: 1,
    ascentSeconds: 1,
    pauseSeconds: 0,
    confidence: 0.9,
  }
}

const reps = [
  rep(1, 0.96, 1),
  rep(2, 1, 0.97),
  rep(3, 0.95, 0.88),
  rep(4, 0.85, 0.95),
  rep(5, 0.8, 0.8, 40),
]
const analysis: SetAnalysis = {
  reps,
  deepestRep: 2,
  fastestRep: 1,
  meanConfidence: 0.9,
  trustworthy: true,
  advice: null,
}

describe('verdict', () => {
  it.each([
    [1, 'Held up'],
    [2, 'Deepest'],
    [3, 'Slower'],
    [4, 'Shallower'],
    [5, 'Shallower, slower'],
  ])('rep %i is "%s"', (index, expected) => {
    expect(verdict(reps[index - 1], analysis)).toBe(expected)
  })
})

describe('leanedMore', () => {
  it('flags a rep leaning more than 5 degrees past the most upright one', () => {
    expect(leanedMore(reps[4], analysis)).toBe(true)
    expect(leanedMore(reps[0], analysis)).toBe(false)
  })
})

describe('formatting', () => {
  it('rounds ratios, angles and seconds, and shows a dash when unknown', () => {
    expect(percent(0.876)).toBe('88%')
    expect(degrees(61.6)).toBe('62°')
    expect(degrees(Number.NaN)).toBe('—')
    expect(seconds(1.26)).toBe('1.3s')
    expect(seconds(Number.NaN)).toBe('—')
  })
})
