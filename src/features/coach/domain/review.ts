import { analyseSet, type SetAnalysis } from './analysis'
import { evaluateRep, type ExerciseProfile, type RepChecks } from './checks'
import { SQUAT } from './exercises/squat'
import { chooseFix, type Fix } from './fix'
import { checkFraming, type FrameSize, type FramingReport } from './framing'
import { clipLeg, type Leg } from './landmarks'
import { findSetWindow, inWindow, type SetWindow } from './set-window'
import type { FrameSample, FramingFrame } from './types'

export type SetReview = {
  profile: ExerciseProfile
  /** The leg the clip is measured on, so that what is drawn is what is measured. */
  leg: Leg
  /** The part of the clip that was reviewed; null when no set was found and all of it was. */
  window: SetWindow | null
  analysis: SetAnalysis
  framing: FramingReport
  reps: RepChecks[]
  fix: Fix | null
}

/**
 * Rep detection and its thresholds were tuned on ten samples a second (see
 * reps.ts). When the clip is analysed at 30 frames a second for a smoother
 * replay, the review still reads the set at ten a second, so the same clip
 * gives the same reps at either accuracy.
 */
export const REVIEW_STEP_SECONDS = 0.1

/** How far from its moment a frame may be, in seconds: only the rounding of its time. */
const SAME_MOMENT_SECONDS = 0.005

/**
 * The frames at 0, 0.1, 0.2 s... Both accuracies read those moments, so what is kept
 * is the same. Counting from the last frame kept would not be: where the body is lost
 * for a while, each accuracy would carry on from a different frame.
 */
export function atReviewRate<T extends { t: number }>(items: readonly T[]): T[] {
  return items.filter(({ t }) => {
    const moment = Math.round(t / REVIEW_STEP_SECONDS) * REVIEW_STEP_SECONDS
    return Math.abs(t - moment) <= SAME_MOMENT_SECONDS
  })
}

/** What the set is measured on: the same moments at either accuracy, without the walks. */
export function samplesOfSet(
  samples: readonly FrameSample[],
  window: SetWindow | null,
): FrameSample[] {
  return inWindow(atReviewRate(samples), window)
}

export type ReviewInput = {
  samples: readonly FrameSample[]
  frames: readonly FramingFrame[]
  size: FrameSize
}

/**
 * Everything the coach says about one clip, in one object: set-up, reps,
 * checks and the one fix. Walking to and from the phone is left out. Pure, so the whole coach is testable without a
 * video or a model.
 */
export function reviewSet(input: ReviewInput, profile: ExerciseProfile = SQUAT): SetReview {
  const leg = clipLeg(input.frames)
  const poses = atReviewRate(input.frames)
  const window = findSetWindow(poses, input.size)
  const frames = inWindow(poses, window)
  const samples = samplesOfSet(input.samples, window)
  const analysis = analyseSet(samples)
  const framing = checkFraming(frames, input.size, profile.view, {
    leg,
    reps: analysis.reps,
  })
  // Only a confirmed view unlocks view-dependent checks; "unknown" does not.
  const viewConfirmed = framing.checks.some((c) => c.id === 'view' && c.status === 'ok')

  const reps = analysis.reps.map((rep) =>
    evaluateRep(profile, { rep, set: analysis, samples }, viewConfirmed),
  )

  return {
    profile,
    leg,
    window,
    analysis,
    framing,
    reps,
    fix: reps.length > 0 ? chooseFix(profile, reps) : null,
  }
}
