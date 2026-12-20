import { analyseSet, type SetAnalysis } from './analysis'
import { evaluateRep, type ExerciseProfile, type RepChecks } from './checks'
import { SQUAT } from './exercises/squat'
import { chooseFix, type Fix } from './fix'
import { checkFraming, type FrameSize, type FramingReport } from './framing'
import type { FrameSample, FramingFrame } from './types'

export type SetReview = {
  profile: ExerciseProfile
  analysis: SetAnalysis
  framing: FramingReport
  reps: RepChecks[]
  fix: Fix | null
}

export type ReviewInput = {
  samples: readonly FrameSample[]
  frames: readonly FramingFrame[]
  size: FrameSize
}

/**
 * Everything the coach says about one clip, in one object: set-up, reps,
 * checks and the one fix. Pure, so the whole coach is testable without a
 * video or a model.
 */
export function reviewSet(input: ReviewInput, profile: ExerciseProfile = SQUAT): SetReview {
  const analysis = analyseSet([...input.samples])
  const framing = checkFraming(input.frames, input.size, profile.view)
  // Only a confirmed view unlocks view-dependent checks; "unknown" does not.
  const viewConfirmed = framing.checks.some((c) => c.id === 'view' && c.status === 'ok')

  const reps = analysis.reps.map((rep) =>
    evaluateRep(profile, { rep, set: analysis, samples: input.samples }, viewConfirmed),
  )

  return {
    profile,
    analysis,
    framing,
    reps,
    fix: reps.length > 0 ? chooseFix(profile, reps) : null,
  }
}
