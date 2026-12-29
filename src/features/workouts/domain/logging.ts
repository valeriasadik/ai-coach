import type { IsoDate } from '../../../shared/dates/iso-date'
import type { ExerciseId } from './exercises'
import type { LoadUnit } from './load'
import type { SessionPoint } from './timeline'
import { MAX_SETS } from './training-plan'
import type { LoggedExercise, LoggedSet, WorkoutSession } from './workout-session'

const DEFAULT_UNIT: LoadUnit = 'kg'

/**
 * The rows of an exercise before anything is typed. Loads start as last time;
 * reps never do, because a filled row would look like a set already done.
 */
export function startExercise(
  exerciseId: ExerciseId,
  sets: number,
  last: SessionPoint | null,
): LoggedExercise {
  // A load from another machine is shown, but not offered as today's.
  const usual = last?.differentSetup ? null : last
  const row: LoggedSet = usual ? { value: usual.load.value, extraKg: usual.load.extraKg } : {}
  return {
    exerciseId,
    unit: last?.load.unit ?? DEFAULT_UNIT,
    sets: Array.from({ length: sets }, () => ({ ...row })),
  }
}

export type SetChange = Partial<LoggedSet>

/**
 * Changes one row. A new load also goes to the rows after it that were still
 * equal and have no reps, so raising the weight is typed once.
 */
export function changeSet(
  exercise: LoggedExercise,
  index: number,
  change: SetChange,
): LoggedExercise {
  const before = exercise.sets[index]
  const changesLoad = 'value' in change || 'extraKg' in change
  const sets = exercise.sets.map((set, position) => {
    if (position === index) return { ...set, ...change }
    const follows =
      changesLoad &&
      position > index &&
      set.reps === undefined &&
      set.value === before.value &&
      set.extraKg === before.extraKg
    return follows ? { ...set, ...change } : set
  })
  return { ...exercise, sets }
}

/** The new row starts with the load of the one before it. */
export function addSet(exercise: LoggedExercise): LoggedExercise {
  if (exercise.sets.length >= MAX_SETS) return exercise
  const last = exercise.sets[exercise.sets.length - 1]
  return { ...exercise, sets: [...exercise.sets, { value: last.value, extraKg: last.extraKg }] }
}

export function removeLastSet(exercise: LoggedExercise): LoggedExercise {
  if (exercise.sets.length <= 1) return exercise
  return { ...exercise, sets: exercise.sets.slice(0, -1) }
}

/** A number means something else in another unit, so loads not used yet are cleared. */
export function changeUnit(exercise: LoggedExercise, unit: LoadUnit): LoggedExercise {
  const sets = exercise.sets.map((set) => (set.reps === undefined ? {} : set))
  return { ...exercise, unit, sets }
}

export function changeNote(exercise: LoggedExercise, text: string): LoggedExercise {
  return { ...exercise, note: text.trim() || undefined }
}

/**
 * The workout with one exercise added or replaced. Only exercises that were
 * touched are stored: the rest have nothing to remember.
 */
export function logExercise(
  session: WorkoutSession | null,
  { date, workoutId }: { date: IsoDate; workoutId: string },
  exercise: LoggedExercise,
): WorkoutSession {
  const exercises = session?.exercises ?? []
  const isNew = exercises.every((item) => item.exerciseId !== exercise.exerciseId)
  return {
    date,
    workoutId,
    exercises: isNew
      ? [...exercises, exercise]
      : exercises.map((item) => (item.exerciseId === exercise.exerciseId ? exercise : item)),
  }
}
