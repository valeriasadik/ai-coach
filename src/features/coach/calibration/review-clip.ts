import { toFrameSample } from '../domain/frame-sample'
import { nearSide } from '../domain/landmarks'
import { reviewSet, type SetReview } from '../domain/review'
import type { ClipFile } from './clip-file'

/** Runs the coach on a saved clip: no video, no model, always the same answer. */
export function reviewClip({ frames, size }: ClipFile): SetReview {
  const poses = frames.map(({ t, points, world }) => ({
    t,
    points: points.map(([x, y, visibility]) => ({ x, y, visibility })),
    world: world.map(([x, y, z]) => ({ x, y, z })),
  }))

  return reviewSet({
    samples: poses.map(({ t, points, world }) =>
      toFrameSample({ t, points, world, size, side: nearSide(points) }),
    ),
    frames: poses.map(({ t, points }) => ({ t, points })),
    size,
  })
}
