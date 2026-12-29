import { Link, useParams } from 'react-router'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { PlannedExerciseItem } from './components/PlannedExerciseItem'
import { WarmUp } from './components/WarmUp'
import { findWorkout, type TrainingPlan, type Workout } from './domain/training-plan'
import { useTrainingPlanQuery } from './hooks/useTrainingPlan'

export function WorkoutPage() {
  const { workoutId } = useParams()
  const query = useTrainingPlanQuery()
  const plan = query.data ?? null
  const workout = plan && findWorkout(plan, workoutId)

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-6 pb-10 sm:pt-8">
      <Link
        to="/workouts"
        className="inline-flex min-h-11 items-center self-start text-label font-semibold text-accent no-underline"
      >
        <span aria-hidden="true">‹&nbsp;</span>
        All workouts
      </Link>

      {query.isError && (
        <Notice>Could not load your training plan. Reload the page to try again.</Notice>
      )}
      {query.isSuccess && !workout && (
        <EmptyBlock title="Workout not found">It is not in your training plan.</EmptyBlock>
      )}
      {plan && workout && <WorkoutDetail plan={plan} workout={workout} />}
    </main>
  )
}

function WorkoutDetail({ plan, workout }: { plan: TrainingPlan; workout: Workout }) {
  const hasEarlierLoads = workout.exercises.some((planned) => planned.earlier.length > 0)
  const hasTempo = workout.exercises.some((planned) => planned.tempo)

  return (
    <>
      <h1 className="m-0 text-title font-bold tracking-title">{workout.name}</h1>
      {hasEarlierLoads && (
        <Notice variant="info">
          These loads come from sessions without a date. After a break, take them as a reference,
          not as a target.
        </Notice>
      )}
      <WarmUp items={plan.warmUp} />
      <Panel title="Exercises">
        <ol className="m-0 list-none p-0">
          {workout.exercises.map((planned) => (
            <PlannedExerciseItem key={planned.exerciseId} planned={planned} />
          ))}
        </ol>
        {hasTempo && (
          <p className="m-0 mt-2 text-caption text-ink-soft">
            Tempo is in seconds: at the start, lowering, at the bottom, rising.
          </p>
        )}
      </Panel>
    </>
  )
}
