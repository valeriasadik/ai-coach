import { toFrameSamples } from '../domain/frame-sample'
import { reviewSet, type SetReview } from '../domain/review'
import type { FramingFrame } from '../domain/types'
import type { ClipFile } from './clip-file'

/** A saved clip's landmarks, in the shape the domain reads. */
export function posesOf({ frames }: ClipFile): FramingFrame[] {
  return frames.map(({ t, points }) => ({
    t,
    points: points.map(([x, y, visibility]) => ({ x, y, visibility })),
  }))
}

/** Runs the coach on a saved clip: no video, no model, always the same answer. */
export function reviewClip(clip: ClipFile): SetReview {
  const { frames, size } = clip
  const poses = posesOf(clip)
  const world = frames.map((frame) => frame.world.map(([x, y, z]) => ({ x, y, z })))

  return reviewSet({ samples: toFrameSamples(poses, world, size), frames: poses, size })
}
