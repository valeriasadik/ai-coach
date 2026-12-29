import { exerciseById, type Exercise, type ExerciseId } from './exercises'
import type { Muscle } from './muscles'
import type { TrainingPlan } from './training-plan'

/** What a muscle does in an exercise. */
export type MuscleRole = 'main' | 'helping' | 'none'

export function roleOf(muscle: Muscle, { primary, secondary }: Exercise): MuscleRole {
  if (primary.includes(muscle)) return 'main'
  return secondary.includes(muscle) ? 'helping' : 'none'
}

export type TrainedBy = { exerciseId: ExerciseId; role: Exclude<MuscleRole, 'none'> }

/** The exercises of the plan that train a muscle: main ones first, each in the plan's order. */
export function exercisesFor(muscle: Muscle, plan: TrainingPlan | null): TrainedBy[] {
  const inPlan = new Set(
    (plan?.workouts ?? []).flatMap((workout) => workout.exercises.map((item) => item.exerciseId)),
  )
  const withRole = (role: TrainedBy['role']) =>
    [...inPlan]
      .filter((exerciseId) => roleOf(muscle, exerciseById(exerciseId)) === role)
      .map((exerciseId) => ({ exerciseId, role }))
  return [...withRole('main'), ...withRole('helping')]
}
