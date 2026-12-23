import { describe, expect, it } from 'vitest'
import type { SetReview } from '../domain/review'
import { findSetWindow } from '../domain/set-window'
import { compare } from './compare'
import { loadJudgedClips } from './load-clips'
import { posesOf, reviewClip } from './review-clip'

const judgedClips = loadJudgedClips().map((judged) => ({ name: judged.truth.clip, ...judged }))

/**
 * Lowering and speed are left out: they sit so close to their limits that one
 * tenth of a second changes them, and they will stop counting (spec D).
 */
const TECHNIQUE = ['depth', 'standUp', 'trunk']

function technique({ reps }: SetReview) {
  return reps.map(({ checks }) =>
    checks.filter(({ id }) => TECHNIQUE.includes(id)).map(({ id, status }) => [id, status]),
  )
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

    expect(technique(whole)).toEqual(technique(trimmed))
    expect(whole.fix).toEqual(trimmed.fix)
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
