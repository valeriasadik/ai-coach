import { exerciseById, type ExerciseId } from '../domain/exercises'
import type { SessionPoint } from '../domain/timeline'
import { formatTarget, type PlannedExercise } from '../domain/training-plan'
import { LastLoad } from './LastLoad'

type ExerciseHeaderProps = {
  exerciseId: ExerciseId
  /** `null` for an exercise that is no longer in the plan. */
  planned: PlannedExercise | null
  last: SessionPoint | null
}

/** What to do, and what was lifted last time. */
export function ExerciseHeader({ exerciseId, planned, last }: ExerciseHeaderProps) {
  const exercise = exerciseById(exerciseId)

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h3 className="m-0 text-body font-semibold">{exercise.name}</h3>
        {planned && (
          <p className="m-0 mt-0.5 text-label text-ink-soft tabular-nums">
            {formatTarget(planned)}
            {planned.tempo && ` · tempo ${planned.tempo}`}
          </p>
        )}
      </div>
      <LastLoad last={last} loadMeaning={exercise.loadMeaning} />
    </div>
  )
}
