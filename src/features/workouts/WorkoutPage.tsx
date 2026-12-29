import { useParams } from 'react-router'
import { formatShortDate } from '../../shared/dates/format'
import type { IsoDate } from '../../shared/dates/iso-date'
import { useToday } from '../../shared/dates/useToday'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { BackLink } from './components/BackLink'
import { PlannedExerciseItem } from './components/PlannedExerciseItem'
import { WarmUp } from './components/WarmUp'
import { WorkoutLog } from './components/WorkoutLog'
import { itemsToLog } from './domain/schedule'
import { isAfterBreak, lastUsual, timelineFor } from './domain/timeline'
import { findWorkout, workoutName, type TrainingPlan, type Workout } from './domain/training-plan'
import { countDoneSets, type WorkoutSession } from './domain/workout-session'
import { useTrainingPlanQuery } from './hooks/useTrainingPlan'
import { useWorkoutSessionsQuery } from './hooks/useWorkoutSessions'

/** Today's workout: what to do, and the rows to log it. */
export function WorkoutPage() {
  const { workoutId } = useParams()
  const today = useToday()
  const planQuery = useTrainingPlanQuery()
  const sessionsQuery = useWorkoutSessionsQuery()
  const plan = planQuery.data ?? null
  const workout = plan && findWorkout(plan, workoutId)

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-6 pb-10 sm:pt-8">
      <BackLink />
      {(planQuery.isError || sessionsQuery.isError) && (
        <Notice>Could not load your workouts. Reload the page to try again.</Notice>
      )}
      {planQuery.isSuccess && !workout && (
        <EmptyBlock title="Workout not found">It is not in your training plan.</EmptyBlock>
      )}
      {plan && workout && sessionsQuery.data && (
        <TodaysWorkout
          key={`${workout.id} ${today}`}
          plan={plan}
          workout={workout}
          sessions={sessionsQuery.data}
          today={today}
        />
      )}
    </main>
  )
}

type TodaysWorkoutProps = {
  plan: TrainingPlan
  workout: Workout
  sessions: readonly WorkoutSession[]
  today: IsoDate
}

function TodaysWorkout({ plan, workout, sessions, today }: TodaysWorkoutProps) {
  const other = sessions.find(
    (session) =>
      session.date === today && session.workoutId !== workout.id && countDoneSets(session) > 0,
  )

  const hasLoads = workout.exercises.some(
    ({ exerciseId }) => timelineFor(exerciseId, plan, sessions).length > 0,
  )

  return (
    <>
      <header>
        <h1 className="m-0 text-title font-bold tracking-title">{workout.name}</h1>
        <p className="m-0 mt-1 text-ink-soft">Today, {formatShortDate(today)}</p>
      </header>
      {hasLoads && isAfterBreak(workout.id, sessions, today) && (
        <Notice variant="info">
          The last loads are more than two weeks old, or have no date. Take them as a reference, not
          as a target.
        </Notice>
      )}
      <WarmUp items={plan.warmUp} />
      {other ? (
        <>
          <Notice variant="info">
            Today already has {workoutName(plan, other.workoutId)}. The app keeps one workout per
            day, so this one is only to read.
          </Notice>
          <Panel title="Exercises">
            <ol className="m-0 list-none p-0">
              {workout.exercises.map((planned) => (
                <PlannedExerciseItem
                  key={planned.exerciseId}
                  planned={planned}
                  last={lastUsual(timelineFor(planned.exerciseId, plan, sessions))}
                />
              ))}
            </ol>
          </Panel>
        </>
      ) : (
        <WorkoutLog
          plan={plan}
          workoutId={workout.id}
          date={today}
          items={itemsToLog(workout, null)}
          sessions={sessions}
        />
      )}
    </>
  )
}
