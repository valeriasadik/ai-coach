import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { formatDate } from '../../shared/dates/format'
import { plural } from '../../shared/text/plural'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Notice } from '../../shared/ui/Notice'
import { BackLink } from './components/BackLink'
import { WorkoutLog } from './components/WorkoutLog'
import { itemsToLog } from './domain/schedule'
import { findWorkout, workoutName, type TrainingPlan } from './domain/training-plan'
import { countDoneSets, type WorkoutSession } from './domain/workout-session'
import { useTrainingPlanQuery } from './hooks/useTrainingPlan'
import { useRemoveWorkoutSession, useWorkoutSessionsQuery } from './hooks/useWorkoutSessions'

/** A workout of another day: the same rows, to correct them, and a way to delete it. */
export function LoggedWorkoutPage() {
  const { date } = useParams()
  const navigate = useNavigate()
  const planQuery = useTrainingPlanQuery()
  const sessionsQuery = useWorkoutSessionsQuery()
  const remove = useRemoveWorkoutSession()
  const session = sessionsQuery.data?.find((item) => item.date === date)
  // While it is being deleted the list no longer has it, and that is not an error.
  const isMissing = sessionsQuery.isSuccess && !session && remove.isIdle

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-6 pb-10 sm:pt-8">
      <BackLink />
      {(planQuery.isError || sessionsQuery.isError) && (
        <Notice>Could not load your workouts. Reload the page to try again.</Notice>
      )}
      {remove.isError && <Notice>Could not delete the workout. Try again.</Notice>}
      {isMissing && (
        <EmptyBlock title="Workout not found">No workout was logged on that day.</EmptyBlock>
      )}
      {session && sessionsQuery.data && planQuery.isSuccess && (
        <LoggedWorkout
          key={session.date}
          plan={planQuery.data}
          session={session}
          sessions={sessionsQuery.data}
          onDelete={() =>
            remove.mutate(session.date, {
              onSuccess: () => navigate('/workouts', { replace: true }),
            })
          }
        />
      )}
    </main>
  )
}

type LoggedWorkoutProps = {
  plan: TrainingPlan | null
  session: WorkoutSession
  sessions: readonly WorkoutSession[]
  onDelete: () => void
}

function LoggedWorkout({ plan, session, sessions, onDelete }: LoggedWorkoutProps) {
  const [confirming, setConfirming] = useState(false)
  // Read once: a row must not disappear while its workout is being edited.
  const [items] = useState(() => itemsToLog(plan && findWorkout(plan, session.workoutId), session))
  const name = workoutName(plan, session.workoutId)

  return (
    <>
      <header>
        <h1 className="m-0 text-title font-bold tracking-title">{name}</h1>
        <p className="m-0 mt-1 text-ink-soft">{formatDate(session.date)}</p>
      </header>
      <WorkoutLog
        plan={plan}
        workoutId={session.workoutId}
        date={session.date}
        items={items}
        sessions={sessions}
      />
      <Button fullWidth onClick={() => setConfirming(true)}>
        Delete this workout
      </Button>
      <ConfirmDialog
        open={confirming}
        title="Delete this workout?"
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => {
          setConfirming(false)
          onDelete()
        }}
        onCancel={() => setConfirming(false)}
      >
        {name} on {formatDate(session.date)}, with {plural(countDoneSets(session), 'set')}, will be
        removed.
      </ConfirmDialog>
    </>
  )
}
