import { it } from 'vitest'
import { compare } from './compare'
import { loadJudgedClips } from './load-clips'
import { reportClip } from './report'
import { reviewClip } from './review-clip'

it('prints the report', () => {
  const judged = loadJudgedClips().map(({ clip, truth }) => ({ review: reviewClip(clip), truth }))
  const total = judged.reduce((sum, { review, truth }) => sum + compare(review, truth).length, 0)

  for (const { review, truth } of judged) console.log(`\n${reportClip(review, truth)}`)
  console.log(`\n${judged.length} clips, ${total} disagreements in total\n`)
})
