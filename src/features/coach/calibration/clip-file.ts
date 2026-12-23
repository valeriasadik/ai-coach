import { z } from 'zod'
import type { FrameSize } from '../domain/framing'
import type { SetReview } from '../domain/review'
import type { FramingFrame, Point3D } from '../domain/types'
import { isClipName } from './clip-name'

const FORMAT_VERSION = 1
const POINTS_IN_A_POSE = 33
/** A millionth of the frame, or of a metre: far below what the model can see. */
const DECIMALS = 6

const clipNameSchema = z.string().refine(isClipName, 'Use lowercase words joined by hyphens')
const tripletsSchema = z
  .array(z.tuple([z.number(), z.number(), z.number()]))
  .length(POINTS_IN_A_POSE)

/** One analysed clip as numbers: everything the rules need, and no image. */
export const clipFileSchema = z.object({
  version: z.literal(FORMAT_VERSION),
  clip: clipNameSchema,
  size: z.object({ width: z.number().positive(), height: z.number().positive() }),
  heightCm: z.number().positive().nullable(),
  frames: z.array(
    z.object({
      t: z.number(),
      /** x, y and visibility of each point, as fractions. */
      points: tripletsSchema,
      /** x, y and z of each point, in metres. */
      world: tripletsSchema,
    }),
  ),
  /** What the coach said when the clip was saved. For reading only; tests ignore it. */
  review: z.unknown(),
})
export type ClipFile = z.infer<typeof clipFileSchema>

const verdictSchema = z.enum(['ok', 'fault', 'unsure'])

/** What a trainer says about the same clip. Written by hand. */
export const truthFileSchema = z.object({
  version: z.literal(FORMAT_VERSION),
  clip: clipNameSchema,
  judgedBy: z.string().min(1),
  confirmed: z.boolean(),
  set: z.object({ start: z.number(), end: z.number() }),
  fix: z.enum(['feet', 'balance', 'depth', 'fullStand', 'none', 'unsure']),
  reps: z.array(
    z.object({
      bottomT: z.number(),
      depth: verdictSchema,
      balance: verdictSchema,
      feet: verdictSchema,
      fullStand: verdictSchema,
      note: z.string(),
    }),
  ),
  knownMistakes: z.array(z.string()),
})
export type TruthFile = z.infer<typeof truthFileSchema>

export type ClipInput = {
  clip: string
  size: FrameSize
  heightCm: number | null
  frames: readonly FramingFrame[]
  /** World points of each entry in `frames`, in the same order. */
  world: readonly (readonly Point3D[])[]
  review: SetReview
}

function round(value: number): number {
  return Number(value.toFixed(DECIMALS))
}

export function toClipFile({ clip, size, heightCm, frames, world, review }: ClipInput): ClipFile {
  const { fix, framing, reps, analysis } = review
  return clipFileSchema.parse({
    version: FORMAT_VERSION,
    clip,
    size,
    heightCm,
    frames: frames.map((frame, i) => ({
      t: frame.t,
      points: frame.points.map((p) => [round(p.x), round(p.y), round(p.visibility)]),
      world: world[i].map((p) => [round(p.x), round(p.y), round(p.z)]),
    })),
    review: { fix, framing, reps, analysis },
  })
}
