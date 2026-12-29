import { clsx } from 'clsx'
import { useState } from 'react'
import { Link } from 'react-router'
import { useToday } from '../../shared/dates/useToday'
import { plural } from '../../shared/text/plural'
import { Button } from '../../shared/ui/Button'
import { BUTTON_BASE, BUTTON_VARIANTS } from '../../shared/ui/button-styles'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { useMeasurementsQuery } from '../measurements/hooks/useMeasurements'
import { useWeighInsQuery } from '../weigh-ins/hooks/useWeighIns'
import { useTrainingPlanQuery } from '../workouts/hooks/useTrainingPlan'
import { useWorkoutSessionsQuery } from '../workouts/hooks/useWorkoutSessions'
import { ImportPreview } from './components/ImportPreview'
import { downloadJson } from './data/download-file'
import {
  backupFileName,
  countMerge,
  createBackup,
  parseBackup,
  planChange,
  type Backup,
  type BackupContent,
} from './domain/backup'
import { useImportBackup } from './hooks/useImportBackup'

type Chosen =
  | { state: 'none' }
  | { state: 'invalid'; fileName: string; problems: string[] }
  | { state: 'valid'; fileName: string; backup: Backup }
  | { state: 'imported'; backup: Backup }

export function DataPage() {
  const today = useToday()
  const weighIns = useWeighInsQuery()
  const measurements = useMeasurementsQuery()
  const trainingPlan = useTrainingPlanQuery()
  const workouts = useWorkoutSessionsQuery()
  const importBackup = useImportBackup()
  const [chosen, setChosen] = useState<Chosen>({ state: 'none' })

  const stored: BackupContent = {
    weighIns: weighIns.data ?? [],
    measurements: measurements.data ?? [],
    trainingPlan: trainingPlan.data ?? null,
    workouts: workouts.data ?? [],
  }
  const loaded = [weighIns, measurements, trainingPlan, workouts].every((query) => query.isSuccess)

  function exportAll() {
    downloadJson(backupFileName(today), createBackup(stored, new Date()))
  }

  async function chooseFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Reset so choosing the same file again (after fixing it) fires a change.
    event.target.value = ''
    if (!file) return
    importBackup.reset()
    const result = parseBackup(await file.text(), today)
    setChosen(
      result.ok
        ? { state: 'valid', fileName: file.name, backup: result.backup }
        : { state: 'invalid', fileName: file.name, problems: result.problems },
    )
  }

  function confirmImport(backup: Backup) {
    importBackup.mutate(backup, { onSuccess: () => setChosen({ state: 'imported', backup }) })
  }

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-8 pb-10 sm:pt-10">
      <header>
        <h1 className="m-0 text-title font-bold tracking-title">Your data</h1>
        <p className="m-0 mt-2 text-ink-soft">
          Everything is stored in this browser, on this device. A backup file is how you keep a copy
          or move it to another device.
        </p>
      </header>

      <Panel title="Back up">
        <p className="m-0 mb-4 text-ink-soft">
          {loaded
            ? `${describeContent(stored)} on this device.`
            : 'Reading what is on this device…'}
        </p>
        <Button fullWidth onClick={exportAll} disabled={!loaded}>
          Download backup
        </Button>
      </Panel>

      <Panel title="Import">
        <p className="m-0 mb-4 text-ink-soft">
          Choose a backup file. You will see what it changes before anything is saved. Days that are
          in both the file and this device take the file&apos;s values. A training plan in the file
          replaces the one here.
        </p>

        {chosen.state === 'valid' ? (
          <ImportPreview
            fileName={chosen.fileName}
            backup={chosen.backup}
            weighIns={countMerge(stored.weighIns, chosen.backup.weighIns)}
            measurements={countMerge(stored.measurements, chosen.backup.measurements)}
            workouts={countMerge(stored.workouts, chosen.backup.workouts)}
            planChange={
              chosen.backup.trainingPlan &&
              planChange(stored.trainingPlan, chosen.backup.trainingPlan)
            }
            busy={importBackup.isPending}
            onConfirm={() => confirmImport(chosen.backup)}
            onCancel={() => setChosen({ state: 'none' })}
          />
        ) : (
          <label
            className={clsx(
              BUTTON_BASE,
              BUTTON_VARIANTS.secondary,
              'min-h-12 w-full cursor-pointer px-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent',
            )}
          >
            Choose a file
            <input
              type="file"
              accept="application/json,.json"
              onChange={chooseFile}
              disabled={!loaded}
              className="sr-only"
            />
          </label>
        )}

        {chosen.state === 'invalid' && (
          <div className="mt-4">
            <Notice>
              <strong className="block">{chosen.fileName} was not imported.</strong>
              <ul className="m-0 mt-2 list-disc pl-5">
                {chosen.problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </Notice>
          </div>
        )}

        {importBackup.isError && (
          <div className="mt-4">
            <Notice>
              The import stopped partway: {String(importBackup.error)}. What was saved stays; you
              can import the same file again.
            </Notice>
          </div>
        )}

        {chosen.state === 'imported' && (
          <div className="mt-4">
            <Notice variant="info">
              Imported {describeContent(chosen.backup)}. See them in{' '}
              <Link to="/weigh-ins" className="font-semibold underline">
                Weight
              </Link>{' '}
              and{' '}
              <Link to="/measurements" className="font-semibold underline">
                Measurements
              </Link>
              {chosen.backup.trainingPlan && (
                <>
                  {' '}
                  and{' '}
                  <Link to="/workouts" className="font-semibold underline">
                    Workouts
                  </Link>
                </>
              )}
              .
            </Notice>
          </div>
        )}
      </Panel>
    </main>
  )
}

const listFormat = new Intl.ListFormat('en-GB')

/** "2 weigh-ins and 1 measurement session", plus workouts and the plan when there are any. */
function describeContent({
  weighIns,
  measurements,
  workouts,
  trainingPlan,
}: BackupContent): string {
  const parts = [
    plural(weighIns.length, 'weigh-in'),
    plural(measurements.length, 'measurement session'),
  ]
  if (workouts.length > 0) parts.push(plural(workouts.length, 'logged workout'))
  if (trainingPlan) parts.push('a training plan')
  return listFormat.format(parts)
}
