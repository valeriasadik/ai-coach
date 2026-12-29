import { Link } from 'react-router'
import { plural } from '../../shared/text/plural'
import { useToday } from '../../shared/dates/useToday'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { Tag } from '../../shared/ui/Tag'
import { WorkoutHistory } from './components/WorkoutHistory'
import { exerciseById } from './domain/exercises'
import { nextWorkout } from './domain/schedule'
import type { Workout } from './domain/training-plan'
import { countDoneSets } from './domain/workout-session'
import { useTrainingPlanQuery } from './hooks/useTrainingPlan'
import { useWorkoutSessionsQuery } from './hooks/useWorkoutSessions'

export function WorkoutsPage() {
  const today = useToday()
  const planQuery = useTrainingPlanQuery()
  const sessionsQuery = useWorkoutSessionsQuery()
  const plan = planQuery.data ?? null
  const sessions = sessionsQuery.data ?? []
  const todays = sessions.find((session) => session.date === today && countDoneSets(session) > 0)
  const next = plan && sessionsQuery.isSuccess ? nextWorkout(plan, sessions) : null

  function tagFor(workout: Workout): string | null {
    if (workout.id === todays?.workoutId) return 'Today'
    return workout.id === next?.id ? 'Next' : null
  }

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-8 pb-10 sm:pt-10">
      <h1 className="m-0 text-title font-bold tracking-title">Workouts</h1>

      {(planQuery.isError || sessionsQuery.isError) && (
        <Notice>Could not load your workouts. Reload the page to try again.</Notice>
      )}

      {planQuery.isSuccess && plan === null && (
        <EmptyBlock title="No training plan yet">
          <p className="m-0">
            <Link to="/data" className="font-semibold text-accent">
              Import a file
            </Link>{' '}
            with your workouts to see them here.
          </p>
        </EmptyBlock>
      )}

      {plan && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {plan.workouts.map((workout) => (
            <li key={workout.id}>
              <WorkoutCard workout={workout} tag={tagFor(workout)} />
            </li>
          ))}
        </ul>
      )}

      {sessions.length > 0 && (
        <Panel title="Logged workouts">
          <WorkoutHistory plan={plan} sessions={sessions} />
        </Panel>
      )}
    </main>
  )
}

function WorkoutCard({ workout, tag }: { workout: Workout; tag: string | null }) {
  const names = workout.exercises.map((planned) => exerciseById(planned.exerciseId).name)

  return (
    <Link
      to={`/workouts/${workout.id}`}
      className="block rounded-card bg-surface p-5 text-ink no-underline"
    >
      <span className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-2 text-section font-semibold">
          {workout.name}
          {tag && <Tag variant="accent">{tag}</Tag>}
        </span>
        <span className="text-label text-ink-soft">{plural(names.length, 'exercise')}</span>
      </span>
      <span className="mt-1 block text-label text-ink-soft">{names.join(' · ')}</span>
    </Link>
  )
}
