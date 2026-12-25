import { describe, expect, it } from 'vitest'
import { atReviewRate, samplesOfSet, type SetReview } from '../domain/review'
import { riseSpeedAt } from '../domain/replay'
import { findSetWindow } from '../domain/set-window'
import type { FrameSample } from '../domain/types'
import type { ClipFile } from './clip-file'
import { compare } from './compare'
import { loadJudgedClips } from './load-clips'
import { posesOf, reviewClip, samplesOf } from './review-clip'

const judgedClips = loadJudgedClips().map((judged) => ({ name: judged.truth.clip, ...judged }))

function statuses({ reps }: SetReview) {
  return reps.map(({ checks }) => checks.map(({ id, status }) => [id, status]))
}

/**
 * The clips were saved in "Best": these are the moments "Faster" would have read.
 * The points are the same, so this does not cover the model seeing them differently.
 */
function inFaster(clip: ClipFile): ClipFile {
  return { ...clip, frames: atReviewRate(clip.frames) }
}

/** The highest speed the replay shows on the way up, at 60 images a second. */
function peakLiveSpeed(samples: readonly FrameSample[], from: number, to: number): number {
  let peak = 0
  for (let t = from; t <= to; t += 1 / 60) peak = Math.max(peak, riseSpeedAt(samples, t))
  return peak
}

/**
 * The coach against a trainer, on real clips. They are personal, so they are
 * not in git: without them this is skipped.
 */
describe.skipIf(judgedClips.length === 0)('real clips', () => {
  it.each(judgedClips)('$name: only the mistakes we know about', ({ clip, truth }) => {
    const mistakes = compare(reviewClip(clip), truth)

    expect(
      mistakes.filter((mistake) => !truth.knownMistakes.includes(mistake)),
      'new mistakes',
    ).toEqual([])
    expect(
      truth.knownMistakes.filter((mistake) => !mistakes.includes(mistake)),
      'fixed: remove them from knownMistakes',
    ).toEqual([])
  })

  it.each(judgedClips)('$name: same result as with the walks cut by hand', ({ clip, truth }) => {
    const { start, end } = truth.set
    const frames = clip.frames.filter(({ t }) => t >= start && t <= end)
    const whole = reviewClip(clip)
    const trimmed = reviewClip({ ...clip, frames })

    expect(statuses(whole)).toEqual(statuses(trimmed))
    expect(whole.fix).toEqual(trimmed.fix)
  })

  it.each(judgedClips)('$name: "Faster" says the same as "Best"', ({ clip }) => {
    const [best, faster] = [reviewClip(clip), reviewClip(inFaster(clip))]

    expect(faster.analysis.reps).toEqual(best.analysis.reps)
    expect(faster.reps).toEqual(best.reps)
    expect(faster.fix).toEqual(best.fix)
  })

  it.each(judgedClips)('$name: the live speed is the same in both modes', ({ clip }) => {
    const { analysis, window } = reviewClip(clip)
    const best = samplesOfSet(samplesOf(clip), window)
    const faster = samplesOfSet(samplesOf(inFaster(clip)), window)

    for (const { bottomT, endT } of analysis.reps) {
      expect(peakLiveSpeed(best, bottomT, endT)).toBe(peakLiveSpeed(faster, bottomT, endT))
    }
  })

  // In all of them the phone was propped up; the person steps between reps.
  it.each(judgedClips)('$name: the phone was still', ({ clip }) => {
    const steady = reviewClip(clip).framing.checks.find(({ id }) => id === 'steady')
    expect(steady?.status).toBe('ok')
  })

  it.each(judgedClips)('$name: the window keeps the set and drops the walks', ({ clip, truth }) => {
    const window = findSetWindow(posesOf(clip), clip.size)
    if (!window) throw new Error('no window found')

    expect(window.start, 'start').toBeLessThanOrEqual(truth.set.start)
    expect(window.end, 'end').toBeGreaterThanOrEqual(truth.set.end)
    expect(window.start, 'walk in').toBeGreaterThan(clip.frames[0].t)
    expect(window.end, 'walk out').toBeLessThan(clip.frames[clip.frames.length - 1].t)
  })
})
