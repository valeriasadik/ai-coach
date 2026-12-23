import { describe, expect, it } from 'vitest'
import { compare } from './compare'
import { loadJudgedClips } from './load-clips'
import { reviewClip } from './review-clip'

const judgedClips = loadJudgedClips()

/**
 * The coach against a trainer, on real clips. They are personal, so they are
 * not in git: without them this is skipped.
 */
describe.skipIf(judgedClips.length === 0)('real clips', () => {
  it.each(judgedClips.map((judged) => ({ name: judged.truth.clip, ...judged })))(
    '$name: only the mistakes we know about',
    ({ clip, truth }) => {
      const mistakes = compare(reviewClip(clip), truth)

      expect(
        mistakes.filter((mistake) => !truth.knownMistakes.includes(mistake)),
        'new mistakes',
      ).toEqual([])
      expect(
        truth.knownMistakes.filter((mistake) => !mistakes.includes(mistake)),
        'fixed: remove them from knownMistakes',
      ).toEqual([])
    },
  )
})
