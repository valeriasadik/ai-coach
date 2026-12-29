import { Link } from 'react-router'
import { plural } from '../../shared/text/plural'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Notice } from '../../shared/ui/Notice'
import { exerciseById } from './domain/exercises'
import type { Workout } from './domain/training-plan'
import { useTrainingPlanQuery } from './hooks/useTrainingPlan'

export function WorkoutsPage() {
  const query = useTrainingPlanQuery()

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-8 pb-10 sm:pt-10">
      <h1 className="m-0 text-title font-bold tracking-title">Workouts</h1>

      {query.isError && (
        <Notice>Could not load your training plan. Reload the page to try again.</Notice>
      )}

      {query.isSuccess && query.data === null && (
        <EmptyBlock title="No training plan yet">
          <p className="m-0">
            <Link to="/data" className="font-semibold text-accent">
              Import a file
            </Link>{' '}
            with your workouts to see them here.
          </p>
        </EmptyBlock>
      )}

      {query.data && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {query.data.workouts.map((workout) => (
            <li key={workout.id}>
              <WorkoutCard workout={workout} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

function WorkoutCard({ workout }: { workout: Workout }) {
  const names = workout.exercises.map((planned) => exerciseById(planned.exerciseId).name)

  return (
    <Link
      to={`/workouts/${workout.id}`}
      className="block rounded-card bg-surface p-5 text-ink no-underline"
    >
      <span className="flex items-baseline justify-between gap-4">
        <span className="text-section font-semibold">{workout.name}</span>
        <span className="text-label text-ink-soft">{plural(names.length, 'exercise')}</span>
      </span>
      <span className="mt-1 block text-label text-ink-soft">{names.join(' · ')}</span>
    </Link>
  )
}
