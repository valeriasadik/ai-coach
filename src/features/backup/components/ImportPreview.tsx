import { formatDate } from '../../../shared/dates/format'
import { plural } from '../../../shared/text/plural'
import { Button } from '../../../shared/ui/Button'
import type { TrainingPlan } from '../../workouts/domain/training-plan'
import type { Backup, MergeCount, PlanChange } from '../domain/backup'

type ImportPreviewProps = {
  fileName: string
  backup: Backup
  weighIns: MergeCount
  measurements: MergeCount
  workouts: MergeCount
  /** `null` when the file has no training plan. */
  planChange: PlanChange | null
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** What an import will change, before anything is saved. */
export function ImportPreview({
  fileName,
  backup,
  weighIns,
  measurements,
  workouts,
  planChange,
  busy,
  onConfirm,
  onCancel,
}: ImportPreviewProps) {
  const dates = [...backup.weighIns, ...backup.measurements, ...backup.workouts]
    .map((record) => record.date)
    .sort()
  const changesPlan = planChange === 'added' || planChange === 'replaced'
  const changesRecords = [weighIns, measurements, workouts].some(
    ({ added, replaced }) => added + replaced > 0,
  )
  const nothingToImport = !changesPlan && !changesRecords

  return (
    <section aria-label="Import preview" className="flex flex-col gap-4">
      <div>
        <p className="m-0 font-semibold break-all">{fileName}</p>
        {dates.length > 0 && (
          <p className="m-0 text-caption text-ink-soft">
            {formatDate(dates[0])} to {formatDate(dates[dates.length - 1])}
          </p>
        )}
      </div>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-label">
        <dt className="font-medium">Weigh-ins</dt>
        <dd className="m-0 text-ink-soft">{describeCount(weighIns)}</dd>
        <dt className="font-medium">Measurements</dt>
        <dd className="m-0 text-ink-soft">{describeCount(measurements)}</dd>
        {backup.workouts.length > 0 && (
          <>
            <dt className="font-medium">Logged workouts</dt>
            <dd className="m-0 text-ink-soft">{describeCount(workouts)}</dd>
          </>
        )}
        {backup.trainingPlan && planChange && (
          <>
            <dt className="font-medium">Training plan</dt>
            <dd className="m-0 text-ink-soft">
              {PLAN_CHANGE_TEXT[planChange]} · {describePlan(backup.trainingPlan)}
            </dd>
          </>
        )}
      </dl>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="primary" fullWidth onClick={onConfirm} disabled={busy || nothingToImport}>
          {busy ? 'Importing…' : nothingToImport ? 'Nothing to import' : 'Import'}
        </Button>
        <Button fullWidth onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </section>
  )
}

const PLAN_CHANGE_TEXT: Record<PlanChange, string> = {
  added: 'New',
  replaced: 'Replaces the plan on this device',
  unchanged: 'Unchanged',
}

function describeCount({ added, replaced, unchanged }: MergeCount): string {
  return `${added} new · ${replaced} replace · ${unchanged} unchanged`
}

function describePlan({ workouts }: TrainingPlan): string {
  const exercises = workouts.flatMap((workout) => workout.exercises)
  const earlier = exercises.reduce((total, exercise) => total + exercise.earlier.length, 0)
  return [
    plural(workouts.length, 'workout'),
    plural(exercises.length, 'exercise'),
    plural(earlier, 'earlier entry', 'earlier entries'),
  ].join(', ')
}
