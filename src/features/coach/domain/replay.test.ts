import { describe, expect, it } from 'vitest'
import { poseAt, replayState, valuesAt } from './replay'
import type { SetReview } from './review'
import type { FramePoint, FramingFrame } from './types'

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

describe('valuesAt', () => {
  it('reports rising speed only while the hip goes up', () => {
    const samples = [
      {
        t: 0,
        hipY: 0.6,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 70,
        trunkLean: 30,
        confidence: 1,
      },
      {
        t: 0.1,
        hipY: 0.55,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 90,
        trunkLean: 25,
        confidence: 1,
      },
      {
        t: 0.2,
        hipY: 0.6,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 70,
        trunkLean: 30,
        confidence: 1,
      },
    ]
    expect(valuesAt(samples, 0.05)).toMatchObject({ kneeAngle: 80, riseSpeed: expect.closeTo(0.5) })
    expect(valuesAt(samples, 0.15)?.riseSpeed).toBe(0)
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
