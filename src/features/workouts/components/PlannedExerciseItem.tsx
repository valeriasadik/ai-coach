import { exerciseById } from '../domain/exercises'
import type { SessionPoint } from '../domain/timeline'
import type { PlannedExercise } from '../domain/training-plan'
import { DemoLink } from './DemoLink'
import { ExerciseHeader } from './ExerciseHeader'

type PlannedExerciseItemProps = { planned: PlannedExercise; last: SessionPoint | null }

/** One exercise of a workout, to read and not to fill. */
export function PlannedExerciseItem({ planned, last }: PlannedExerciseItemProps) {
  return (
    <li className="border-t border-line py-3 first:border-t-0">
      <ExerciseHeader exerciseId={planned.exerciseId} planned={planned} last={last} />
      {planned.demoUrl && (
        <DemoLink url={planned.demoUrl} name={exerciseById(planned.exerciseId).name} />
      )}
    </li>
  )
}
