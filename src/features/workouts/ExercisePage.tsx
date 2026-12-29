import { useParams } from 'react-router'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { BackLink } from './components/BackLink'
import { DemoLink } from './components/DemoLink'
import { EvolutionPanel } from './components/EvolutionPanel'
import { MusclesPanel } from './components/MusclesPanel'
import { SessionTable } from './components/SessionTable'
import { exerciseById, isExerciseId, type ExerciseId } from './domain/exercises'
import { timelineFor } from './domain/timeline'
import { findPlanned, formatTarget, type TrainingPlan } from './domain/training-plan'
import type { WorkoutSession } from './domain/workout-session'
import { useTrainingPlanQuery } from './hooks/useTrainingPlan'
import { useWorkoutSessionsQuery } from './hooks/useWorkoutSessions'

export function ExercisePage() {
  const { exerciseId = '' } = useParams()
  const planQuery = useTrainingPlanQuery()
  const sessionsQuery = useWorkoutSessionsQuery()

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-6 pb-10 sm:pt-8">
      {(planQuery.isError || sessionsQuery.isError) && (
        <Notice>Could not load your workouts. Reload the page to try again.</Notice>
      )}
      {!isExerciseId(exerciseId) ? (
        <>
          <BackLink />
          <EmptyBlock title="Exercise not found">It is not in the catalogue.</EmptyBlock>
        </>
      ) : (
        planQuery.isSuccess &&
        sessionsQuery.data && (
          <ExerciseDetail
            key={exerciseId}
            exerciseId={exerciseId}
            plan={planQuery.data}
            sessions={sessionsQuery.data}
          />
        )
      )}
    </main>
  )
}

type ExerciseDetailProps = {
  exerciseId: ExerciseId
  plan: TrainingPlan | null
  sessions: readonly WorkoutSession[]
}

function ExerciseDetail({ exerciseId, plan, sessions }: ExerciseDetailProps) {
  const { name } = exerciseById(exerciseId)
  const found = plan && findPlanned(plan, exerciseId)
  const timeline = timelineFor(exerciseId, plan, sessions)

  return (
    <>
      {found ? (
        <BackLink to={`/workouts/${found.workout.id}`}>{found.workout.name}</BackLink>
      ) : (
        <BackLink />
      )}
      <header>
        <h1 className="m-0 text-title font-bold tracking-title">{name}</h1>
        {found && (
          <p className="m-0 mt-1 text-ink-soft tabular-nums">
            {formatTarget(found.planned)}
            {found.planned.tempo && ` · tempo ${found.planned.tempo}`}
          </p>
        )}
        {found?.planned.demoUrl && <DemoLink url={found.planned.demoUrl} name={name} />}
      </header>
      {timeline.length === 0 ? (
        <EmptyBlock title="No sessions yet">
          Log this exercise in a workout to see how it changes.
        </EmptyBlock>
      ) : (
        <EvolutionPanel exerciseId={exerciseId} timeline={timeline} />
      )}
      <MusclesPanel exerciseId={exerciseId} plan={plan} />
      {timeline.length > 0 && (
        <Panel title="Sessions">
          <SessionTable timeline={timeline} />
        </Panel>
      )}
    </>
  )
}
