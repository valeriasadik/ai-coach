import { describe, expect, it } from 'vitest'
import { poseAt, replayState, riseSpeedAt, valuesAt } from './replay'
import type { SetReview } from './review'
import type { FramePoint, FrameSample, FramingFrame } from './types'

function frame(t: number, x: number): FramingFrame {
  const points: FramePoint[] = Array.from({ length: 33 }, () => ({ x, y: 0.5, visibility: 0.9 }))
  return { t, points }
}

describe('poseAt', () => {
  it('blends the analysed frames around the moment', () => {
    const pose = poseAt([frame(0, 0.2), frame(0.1, 0.4)], 0.025)
    expect(pose?.[0].x).toBeCloseTo(0.25)
  })

  it('shows nothing across a long gap instead of guessing', () => {
    expect(poseAt([frame(0, 0.2), frame(2, 0.4)], 1)).toBeNull()
  })
})

function sample(t: number, hipY: number, kneeAngle = 90): FrameSample {
  return {
    t,
    hipY,
    kneeAngle,
    thighAngle: 20,
    ankleGap: 0.1,
    shinLean: 25,
    trunkLean: 30,
    confidence: 1,
  }
}

describe('valuesAt', () => {
  it('blends the analysed samples around the moment', () => {
    const samples = [sample(0, 0.6, 70), sample(0.1, 0.55, 90)]
    expect(valuesAt(samples, 0.05)).toMatchObject({ kneeAngle: 80, hipY: expect.closeTo(0.575) })
  })
})

describe('riseSpeedAt', () => {
  /** The hip going from `from` to `to` in one second, read `perSecond` times. */
  function move(from: number, to: number, perSecond: number): FrameSample[] {
    return Array.from({ length: perSecond + 1 }, (_, i) =>
      sample(i / perSecond, from + ((to - from) * i) / perSecond),
    )
  }

  it('is the speed of the hip going up, and 0 going down', () => {
    expect(riseSpeedAt(move(0.6, 0.4, 10), 0.5)).toBeCloseTo(0.2)
    expect(riseSpeedAt(move(0.4, 0.6, 10), 0.5)).toBe(0)
  })

  it('is hardly changed by a point that shakes, however close the frames are', () => {
    const shaking = move(0.6, 0.4, 30).map((s, i) => ({
      ...s,
      hipY: s.hipY + (i % 2 === 0 ? 0.002 : -0.002),
    }))
    expect(riseSpeedAt(shaking, 0.5)).toBeGreaterThan(0.18)
    expect(riseSpeedAt(shaking, 0.5)).toBeLessThan(0.22)
  })

  it('uses only the time it has at the first and last frame', () => {
    expect(riseSpeedAt(move(0.6, 0.4, 10), 0)).toBeCloseTo(0.2)
    expect(riseSpeedAt(move(0.6, 0.4, 10), 1)).toBeCloseTo(0.2)
  })

  it('is 0 with nothing to compare', () => {
    expect(riseSpeedAt([], 0.5)).toBe(0)
    expect(riseSpeedAt([sample(0, 0.5)], 0)).toBe(0)
    expect(riseSpeedAt(move(0.6, 0.4, 10), 3)).toBe(0)
  })
})

describe('replayState', () => {
  const rep = (index: number, startT: number) => ({
    index,
    startT,
    bottomT: startT + 2,
    endT: startT + 4,
    pauseSeconds: 0.4,
  })
  const review = {
    analysis: { reps: [rep(1, 1), rep(2, 6)] },
    reps: [
      { rep: 1, met: 4, judged: 5, borderline: 0, checks: [] },
      { rep: 2, met: 5, judged: 5, borderline: 0, checks: [] },
    ],
  } as unknown as SetReview

  it.each([
    [0.5, 'Getting ready', null, 0],
    [2, 'Lowering', 1, 0],
    [3.1, 'Bottom', 1, 0],
    [4, 'Rising', 1, 0],
    [5.5, 'Standing', 1, 1],
    [11, 'Set done', 2, 2],
  ])('at %fs: %s, rep %s, %i finished', (t, phase, current, finishedCount) => {
    const state = replayState(review, t)
    expect(state.phase).toBe(phase)
    expect(state.rep).toBe(current)
    expect(state.finished).toHaveLength(finishedCount)
  })

  it('reveals each score when its rep finishes', () => {
    expect(replayState(review, 5.5).finished).toEqual([{ rep: 1, score: 80 }])
    expect(replayState(review, 11).setDone).toBe(true)
  })
})
