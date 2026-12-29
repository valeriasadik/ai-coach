import { Link } from 'react-router'
import { formatDate } from '../../../shared/dates/format'
import { DataTable } from '../../../shared/ui/DataTable'
import { workoutName, type TrainingPlan } from '../domain/training-plan'
import { countDoneSets, type WorkoutSession } from '../domain/workout-session'

type WorkoutHistoryProps = { plan: TrainingPlan | null; sessions: readonly WorkoutSession[] }

/** Logged workouts, newest first. The date opens the workout, to edit or delete it. */
export function WorkoutHistory({ plan, sessions }: WorkoutHistoryProps) {
  return (
    <DataTable
      caption="Logged workouts"
      columns={[
        {
          key: 'date',
          header: 'Date',
          render: (session: WorkoutSession) => (
            <Link
              to={`/workouts/sessions/${session.date}`}
              className="inline-flex min-h-11 items-center font-semibold text-accent"
            >
              {formatDate(session.date)}
            </Link>
          ),
        },
        {
          key: 'workout',
          header: 'Workout',
          render: (session) => workoutName(plan, session.workoutId),
        },
        { key: 'sets', header: 'Sets', numeric: true, render: countDoneSets },
      ]}
      rows={[...sessions].reverse()}
      getRowKey={(session) => session.date}
    />
  )
}
