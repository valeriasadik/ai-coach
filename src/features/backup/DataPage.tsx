import { clsx } from 'clsx'
import { useState } from 'react'
import { Link } from 'react-router'
import { formatDate } from '../../shared/dates/format'
import { useToday } from '../../shared/dates/useToday'
import { Button } from '../../shared/ui/Button'
import { BUTTON_BASE, BUTTON_VARIANTS } from '../../shared/ui/button-styles'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { useMeasurementsQuery } from '../measurements/hooks/useMeasurements'
import { useWeighInsQuery } from '../weigh-ins/hooks/useWeighIns'
import { downloadJson } from './data/download-file'
import {
  backupFileName,
  countMerge,
  createBackup,
  parseBackup,
  type Backup,
  type MergeCount,
} from './domain/backup'
import { useImportBackup } from './hooks/useImportBackup'

type Chosen =
  | { state: 'none' }
  | { state: 'invalid'; fileName: string; problems: string[] }
  | { state: 'valid'; fileName: string; backup: Backup }
  | { state: 'imported'; backup: Backup }

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

export function DataPage() {
  const today = useToday()
  const weighIns = useWeighInsQuery()
  const measurements = useMeasurementsQuery()
  const importBackup = useImportBackup()
  const [chosen, setChosen] = useState<Chosen>({ state: 'none' })

  const storedWeighIns = weighIns.data ?? []
  const storedSessions = measurements.data ?? []
  const loaded = weighIns.isSuccess && measurements.isSuccess

  function exportAll() {
    downloadJson(backupFileName(today), createBackup(storedWeighIns, storedSessions, new Date()))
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
            ? `${plural(storedWeighIns.length, 'weigh-in', 'weigh-ins')} and ${plural(storedSessions.length, 'measurement session', 'measurement sessions')} on this device.`
            : 'Reading what is on this device…'}
        </p>
        <Button fullWidth onClick={exportAll} disabled={!loaded}>
          Download backup
        </Button>
      </Panel>

      <Panel title="Import">
        <p className="m-0 mb-4 text-ink-soft">
          Choose a backup file. You will see what it changes before anything is saved. Days that are
          in both the file and this device take the file&apos;s values.
        </p>

        {chosen.state === 'valid' ? (
          <ImportPreview
            fileName={chosen.fileName}
            backup={chosen.backup}
            weighIns={countMerge(storedWeighIns, chosen.backup.weighIns)}
            measurements={countMerge(storedSessions, chosen.backup.measurements)}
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
              Imported {plural(chosen.backup.weighIns.length, 'weigh-in', 'weigh-ins')} and{' '}
              {plural(
                chosen.backup.measurements.length,
                'measurement session',
                'measurement sessions',
              )}
              . See them in{' '}
              <Link to="/weigh-ins" className="font-semibold underline">
                Weight
              </Link>{' '}
              and{' '}
              <Link to="/measurements" className="font-semibold underline">
                Measurements
              </Link>
              .
            </Notice>
          </div>
        )}
      </Panel>
    </main>
  )
}

type PreviewProps = {
  fileName: string
  backup: Backup
  weighIns: MergeCount
  measurements: MergeCount
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

function ImportPreview({
  fileName,
  backup,
  weighIns,
  measurements,
  busy,
  onConfirm,
  onCancel,
}: PreviewProps) {
  const dates = [...backup.weighIns, ...backup.measurements].map((record) => record.date).sort()
  const changes = weighIns.added + weighIns.replaced + measurements.added + measurements.replaced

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
      </dl>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="primary" fullWidth onClick={onConfirm} disabled={busy || changes === 0}>
          {busy ? 'Importing…' : changes === 0 ? 'Nothing to import' : 'Import'}
        </Button>
        <Button fullWidth onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </section>
  )
}

function describeCount({ added, replaced, unchanged }: MergeCount): string {
  return `${added} new · ${replaced} replace · ${unchanged} unchanged`
}
