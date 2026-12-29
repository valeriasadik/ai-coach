import { z } from 'zod'
import { unknownField } from '../../../shared/validation/unknown-field'
import { isExerciseId, type ExerciseId } from './exercises'
import { loadSchema } from './load'

export const MAX_REPS = 100
export const MAX_SETS = 20

const SETS_MESSAGE = `must be a whole number, 1–${MAX_SETS}`
const REPS_MESSAGE = `must be a whole number, 0–${MAX_REPS}`

const text = z.string().trim().min(1, { error: 'is empty' })
export const noteSchema = text
export const repsSchema = z
  .int({ error: REPS_MESSAGE })
  .min(0, { error: REPS_MESSAGE })
  .max(MAX_REPS, { error: REPS_MESSAGE })

/** The file comes from outside and a link is something people tap, so only plain web pages. */
const demoUrl = z.url({ protocol: /^https$/, error: 'is not an https link' })

/**
 * A session from before the app. The spreadsheet it comes from has no dates,
 * so it is numbered and never given an invented date.
 */
const earlierSessionSchema = z.strictObject(
  {
    number: z.int({ error: 'must be a whole number' }).min(1, { error: 'must be 1 or more' }),
    load: loadSchema,
    /** Reps of each set, when they were written down. */
    reps: z.array(repsSchema).optional(),
    /** Another machine or gym: the load does not compare with the usual one. */
    differentSetup: z.literal(true, { error: 'must be true or left out' }).optional(),
    note: text.optional(),
  },
  { error: unknownField },
)

export const exerciseIdSchema = z.custom<ExerciseId>(
  (id) => typeof id === 'string' && isExerciseId(id),
  { error: (issue) => `"${String(issue.input)}" is not in the exercise catalogue` },
)

export const workoutIdSchema = z
  .string()
  .regex(/^[a-z0-9-]+$/, { error: 'must be lower case letters, digits and "-"' })

const plannedExerciseSchema = z.strictObject(
  {
    exerciseId: exerciseIdSchema,
    sets: z
      .int({ error: SETS_MESSAGE })
      .min(1, { error: SETS_MESSAGE })
      .max(MAX_SETS, { error: SETS_MESSAGE }),
    reps: repsSchema,
    perSide: z.literal(true, { error: 'must be true or left out' }).optional(),
    /** Seconds at the start, lowering, at the bottom and rising, for example "1-2-0-1". */
    tempo: z
      .string()
      .regex(/^\d+(-\d+){3}$/, { error: 'must look like 1-2-0-1' })
      .optional(),
    demoUrl: demoUrl.optional(),
    earlier: z.array(earlierSessionSchema),
  },
  { error: unknownField },
)

const workoutSchema = z.strictObject(
  {
    id: workoutIdSchema,
    name: text,
    exercises: z
      .array(plannedExerciseSchema)
      .min(1, { error: 'is empty' })
      .refine((items) => hasNoRepeats(items.map((item) => item.exerciseId)), {
        error: 'repeats an exercise',
      }),
  },
  { error: unknownField },
)

const warmUpItemSchema = z.strictObject(
  {
    name: text,
    /** How much, for example "5 per side". */
    dose: text.optional(),
    demoUrl: demoUrl.optional(),
    optional: z.literal(true, { error: 'must be true or left out' }).optional(),
  },
  { error: unknownField },
)

export const trainingPlanSchema = z.strictObject(
  {
    warmUp: z.array(warmUpItemSchema),
    workouts: z
      .array(workoutSchema)
      .min(1, { error: 'is empty' })
      .refine((items) => hasNoRepeats(items.map((item) => item.id)), {
        error: 'repeats a workout id',
      }),
  },
  { error: unknownField },
)

export type EarlierSession = z.infer<typeof earlierSessionSchema>
export type PlannedExercise = z.infer<typeof plannedExerciseSchema>
export type Workout = z.infer<typeof workoutSchema>
export type WarmUpItem = z.infer<typeof warmUpItemSchema>
export type TrainingPlan = z.infer<typeof trainingPlanSchema>

export function hasNoRepeats(values: readonly string[]): boolean {
  return new Set(values).size === values.length
}

export function findWorkout(plan: TrainingPlan, id: string | undefined): Workout | null {
  return plan.workouts.find((workout) => workout.id === id) ?? null
}

/** Where the plan has an exercise: the first workout with it. */
export function findPlanned(
  plan: TrainingPlan,
  exerciseId: ExerciseId,
): { workout: Workout; planned: PlannedExercise } | null {
  for (const workout of plan.workouts) {
    const planned = workout.exercises.find((item) => item.exerciseId === exerciseId)
    if (planned) return { workout, planned }
  }
  return null
}

/** The name in the plan, or the id when a newer plan no longer has that workout. */
export function workoutName(plan: TrainingPlan | null, id: string): string {
  return (plan && findWorkout(plan, id)?.name) ?? id
}

/** "3 × 8", "2 × 12 per side" */
export function formatTarget({ sets, reps, perSide }: PlannedExercise): string {
  return `${sets} × ${reps}${perSide ? ' per side' : ''}`
}
