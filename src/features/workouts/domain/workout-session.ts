import { z } from 'zod'
import type { IsoDate } from '../../../shared/dates/iso-date'
import { unknownField } from '../../../shared/validation/unknown-field'
import { LOAD_UNITS, loadNumberSchema, type Load } from './load'
import {
  exerciseIdSchema,
  hasNoRepeats,
  MAX_SETS,
  noteSchema,
  repsSchema,
  workoutIdSchema,
} from './training-plan'

/**
 * One row of the log. Load and reps are typed one after the other and saved at
 * once, so a row can be stored half filled. It counts once it has both.
 */
const loggedSetSchema = z.strictObject(
  {
    value: loadNumberSchema.optional(),
    /** The small add-on weight some plate machines have. */
    extraKg: loadNumberSchema.optional(),
    reps: repsSchema.optional(),
  },
  { error: unknownField },
)

const loggedExerciseSchema = z.strictObject(
  {
    exerciseId: exerciseIdSchema,
    /** One unit for the whole exercise: nobody changes from kg to plates between sets. */
    unit: z.enum(LOAD_UNITS, { error: `must be one of: ${LOAD_UNITS.join(', ')}` }),
    sets: z
      .array(loggedSetSchema)
      .min(1, { error: 'is empty' })
      .max(MAX_SETS, { error: `has more than ${MAX_SETS} sets` }),
    /** Another machine or gym: the load does not compare with the usual one. */
    differentSetup: z.literal(true, { error: 'must be true or left out' }).optional(),
    note: noteSchema.optional(),
  },
  { error: unknownField },
)

export const workoutSessionSchema = z.strictObject(
  {
    date: z.string(),
    /** The workout of the plan. A later plan may no longer have it. */
    workoutId: workoutIdSchema,
    exercises: z
      .array(loggedExerciseSchema)
      .min(1, { error: 'is empty' })
      .refine((items) => hasNoRepeats(items.map((item) => item.exerciseId)), {
        error: 'repeats an exercise',
      }),
  },
  { error: unknownField },
)

export type LoggedSet = z.infer<typeof loggedSetSchema>
export type LoggedExercise = z.infer<typeof loggedExerciseSchema>
/** A workout done on one day. One per date, like weigh-ins. */
export type WorkoutSession = Omit<z.infer<typeof workoutSessionSchema>, 'date'> & { date: IsoDate }

export type DoneSet = { load: Load; reps: number }

/** The sets that were really done. A set of 0 reps was tried, but it lifted nothing. */
export function doneSets({ sets, unit }: LoggedExercise): DoneSet[] {
  return sets.flatMap(({ value, extraKg, reps }) => {
    if (value === undefined || !reps) return []
    return [{ load: { value, unit, ...(extraKg && { extraKg }) }, reps }]
  })
}

export function countDoneSets(session: WorkoutSession): number {
  return session.exercises.reduce((total, exercise) => total + doneSets(exercise).length, 0)
}
