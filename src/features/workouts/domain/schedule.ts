import type { ExerciseId } from './exercises'
import type { PlannedExercise, TrainingPlan, Workout } from './training-plan'
import { countDoneSets, type WorkoutSession } from './workout-session'

/**
 * The workout after the last one done, going round the plan. It is a
 * suggestion: any other can be opened. The first one when nothing is logged.
 */
export function nextWorkout(plan: TrainingPlan, sessions: readonly WorkoutSession[]): Workout {
  const positionOf = (session: WorkoutSession) =>
    plan.workouts.findIndex((workout) => workout.id === session.workoutId)

  const last = [...sessions]
    .sort((a, b) => a.date.localeCompare(b.date))
    // A workout with nothing done, or from an older plan, says nothing about what follows.
    .findLast((session) => countDoneSets(session) > 0 && positionOf(session) >= 0)
  if (!last) return plan.workouts[0]
  return plan.workouts[(positionOf(last) + 1) % plan.workouts.length]
}

export type LogItem = {
  exerciseId: ExerciseId
  /** `null` when the plan no longer has it. */
  planned: PlannedExercise | null
}

/** The exercises of a workout, plus those a logged session has and the plan no longer does. */
export function itemsToLog(workout: Workout | null, session: WorkoutSession | null): LogItem[] {
  const planned = workout?.exercises ?? []
  const removed = (session?.exercises ?? []).filter(({ exerciseId }) =>
    planned.every((item) => item.exerciseId !== exerciseId),
  )
  return [
    ...planned.map((item) => ({ exerciseId: item.exerciseId, planned: item })),
    ...removed.map(({ exerciseId }) => ({ exerciseId, planned: null })),
  ]
}
