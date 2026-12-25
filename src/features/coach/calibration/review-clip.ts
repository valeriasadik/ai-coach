import { toFrameSamples } from '../domain/frame-sample'
import { reviewSet, type SetReview } from '../domain/review'
import type { FrameSample, FramingFrame } from '../domain/types'
import type { ClipFile } from './clip-file'

/** A saved clip's landmarks, in the shape the domain reads. */
export function posesOf({ frames }: ClipFile): FramingFrame[] {
  return frames.map(({ t, points }) => ({
    t,
    points: points.map(([x, y, visibility]) => ({ x, y, visibility })),
  }))
}

/** A saved clip's measurements, one per frame. */
export function samplesOf(clip: ClipFile): FrameSample[] {
  const world = clip.frames.map((frame) => frame.world.map(([x, y, z]) => ({ x, y, z })))
  return toFrameSamples(posesOf(clip), world, clip.size)
}

/** Runs the coach on a saved clip: no video, no model, always the same answer. */
export function reviewClip(clip: ClipFile): SetReview {
  return reviewSet({ samples: samplesOf(clip), frames: posesOf(clip), size: clip.size })
}
