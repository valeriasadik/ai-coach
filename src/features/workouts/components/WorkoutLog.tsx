import { useState } from 'react'
import type { IsoDate } from '../../../shared/dates/iso-date'
import { Notice } from '../../../shared/ui/Notice'
import { Panel } from '../../../shared/ui/Panel'
import type { ExerciseId } from '../domain/exercises'
import { logExercise, startExercise } from '../domain/logging'
import { isAfterBreak, lastUsual, timelineFor } from '../domain/timeline'
import type { PlannedExercise, TrainingPlan } from '../domain/training-plan'
import type { LoggedExercise, WorkoutSession } from '../domain/workout-session'
import { useSaveWorkoutSession } from '../hooks/useWorkoutSessions'
import { ExerciseLog } from './ExerciseLog'

/** Rows for an exercise that is no longer in the plan and had none stored. */
const DEFAULT_SETS = 1

export type LogItem = { exerciseId: ExerciseId; planned: PlannedExercise | null }

type WorkoutLogProps = {
  plan: TrainingPlan | null
  workoutId: string
  date: IsoDate
  items: readonly LogItem[]
  /** Every logged workout, this one included if it was already started. */
  sessions: readonly WorkoutSession[]
}

/**
 * The rows of a workout, saved on every change. Give it a `key` with the
 * workout and the date: it reads what is stored only when it opens.
 */
export function WorkoutLog({ plan, workoutId, date, items, sessions }: WorkoutLogProps) {
  const save = useSaveWorkoutSession()
  const [session, setSession] = useState<WorkoutSession | null>(
    () => sessions.find((item) => item.date === date && item.workoutId === workoutId) ?? null,
  )
  const before = sessions.filter((item) => item.date < date)
  const rows = items.map(({ exerciseId, planned }) => {
    const last = lastUsual(timelineFor(exerciseId, plan, before))
    const stored = session?.exercises.find((item) => item.exerciseId === exerciseId)
    return {
      planned,
      last,
      exercise: stored ?? startExercise(exerciseId, planned?.sets ?? DEFAULT_SETS, last),
    }
  })
  const showsOldLoads = rows.some((row) => row.last) && isAfterBreak(workoutId, before, date)

  function handleChange(exercise: LoggedExercise) {
    const next = logExercise(session, { date, workoutId }, exercise)
    setSession(next)
    save.mutate(next)
  }

  return (
    <>
      {showsOldLoads && (
        <Notice variant="info">
          The last loads are more than two weeks old, or have no date. Take them as a reference, not
          as a target.
        </Notice>
      )}
      {save.isError && (
        <Notice>
          The last change was not saved: {save.error.message} Change it again to retry.
        </Notice>
      )}
      <Panel title="Exercises">
        <ol className="m-0 list-none p-0">
          {rows.map(({ planned, last, exercise }) => (
            <ExerciseLog
              key={exercise.exerciseId}
              planned={planned}
              last={last}
              exercise={exercise}
              onChange={handleChange}
            />
          ))}
        </ol>
        <p className="m-0 mt-2 text-caption text-ink-soft">
          Every change is saved on this device. A set counts when it has reps.
          {rows.some((row) => row.planned?.tempo) &&
            ' Tempo is in seconds: at the start, lowering, at the bottom, rising.'}
        </p>
      </Panel>
    </>
  )
}
