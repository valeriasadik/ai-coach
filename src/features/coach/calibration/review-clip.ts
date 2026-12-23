import { toFrameSamples } from '../domain/frame-sample'
import { reviewSet, type SetReview } from '../domain/review'
import type { ClipFile } from './clip-file'

/** Runs the coach on a saved clip: no video, no model, always the same answer. */
export function reviewClip({ frames, size }: ClipFile): SetReview {
  const poses = frames.map(({ t, points }) => ({
    t,
    points: points.map(([x, y, visibility]) => ({ x, y, visibility })),
  }))
  const world = frames.map((frame) => frame.world.map(([x, y, z]) => ({ x, y, z })))

  return reviewSet({ samples: toFrameSamples(poses, world, size), frames: poses, size })
}
