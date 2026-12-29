import { exerciseById } from '../domain/exercises'
import { formatLoad } from '../domain/load'
import {
  formatTarget,
  lastUsualSession,
  type EarlierSession,
  type PlannedExercise,
} from '../domain/training-plan'
import { DemoLink } from './DemoLink'

/** One exercise of a workout: what to do, and what was lifted last time. */
export function PlannedExerciseItem({ planned }: { planned: PlannedExercise }) {
  const exercise = exerciseById(planned.exerciseId)
  const last = lastUsualSession(planned.earlier)

  return (
    <li className="border-t border-line py-3 first:border-t-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="m-0 text-body font-semibold">{exercise.name}</h3>
          <p className="m-0 mt-0.5 text-label text-ink-soft tabular-nums">
            {formatTarget(planned)}
            {planned.tempo && ` · tempo ${planned.tempo}`}
          </p>
        </div>
        <LastSession session={last} isAssistance={exercise.loadMeaning === 'assistance'} />
      </div>
      {planned.demoUrl && <DemoLink url={planned.demoUrl} name={exercise.name} />}
    </li>
  )
}

function LastSession({
  session,
  isAssistance,
}: {
  session: EarlierSession | null
  isAssistance: boolean
}) {
  if (!session) return <p className="m-0 shrink-0 text-label text-ink-soft">Not done yet</p>

  const details = [
    session.reps && `${session.reps.join(', ')} reps`,
    session.differentSetup && 'Different machine',
  ].filter(Boolean)

  return (
    <div className="shrink-0 text-right tabular-nums">
      <p className="m-0 text-caption text-ink-soft">{isAssistance ? 'Last assistance' : 'Last'}</p>
      <p className="m-0 text-section font-semibold">{formatLoad(session.load)}</p>
      {details.length > 0 && (
        <p className="m-0 text-caption text-ink-soft">{details.join(' · ')}</p>
      )}
    </div>
  )
}
