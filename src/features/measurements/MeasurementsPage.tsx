import { Link } from 'react-router'
import { useState } from 'react'
import { formatDate } from '../../shared/dates/format'
import { useToday } from '../../shared/dates/useToday'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Icon } from '../../shared/ui/icons'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { Sheet } from '../../shared/ui/Sheet'
import { FocusMeasurement } from './components/FocusMeasurement'
import { MeasurementForm } from './components/MeasurementForm'
import { MeasurementTrendPanel } from './components/MeasurementTrendPanel'
import { NextSession } from './components/NextSession'
import { ProgressTable } from './components/ProgressTable'
import { SessionHistory } from './components/SessionHistory'
import { summarizeProgress } from './domain/progress'
import { nextSessionDue } from './domain/schedule'
import type { MeasurementSession, MeasurementType } from './domain/types'
import { useMeasurementsQuery, useRemoveMeasurement } from './hooks/useMeasurements'

/** The upper waist is what most goals in the trainer's plan move first. */
const DEFAULT_FOCUS: MeasurementType = 'waistHigh'

type SheetState =
  { mode: 'closed' } | { mode: 'new' } | { mode: 'edit'; session: MeasurementSession }

export function MeasurementsPage() {
  const today = useToday()
  const query = useMeasurementsQuery()
  const remove = useRemoveMeasurement()
  const [sheet, setSheet] = useState<SheetState>({ mode: 'closed' })
  const [deleting, setDeleting] = useState<MeasurementSession | null>(null)
  // The focus card and the trend show the same measurement, chosen in the trend.
  const [focusType, setFocusType] = useState<MeasurementType>(DEFAULT_FOCUS)

  const sessions = query.data ?? []
  const hasSessions = sessions.length > 0
  const progress = summarizeProgress(sessions)
  const focus = progress.find((row) => row.type === focusType)
  const sessionsWithFocus = sessions.filter(
    (session) => session.values[focusType] !== undefined,
  ).length
  const editing = sheet.mode === 'edit' ? sheet.session : null
  const closeSheet = () => setSheet({ mode: 'closed' })

  function confirmDelete() {
    if (!deleting) return
    remove.mutate(deleting.date)
    setDeleting(null)
  }

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-8 pb-10 sm:pt-10">
      <header className="flex items-center justify-between gap-4">
        <h1 className="m-0 text-title font-bold tracking-title">Measurements</h1>
        <Button
          variant="primary"
          className="rounded-full"
          onClick={() => setSheet({ mode: 'new' })}
        >
          <Icon name="plus" size={18} />
          Measure
        </Button>
      </header>

      {query.isSuccess && <NextSession next={nextSessionDue(sessions, today)} />}

      {query.isError && (
        <Notice>Could not load your measurements. Reload the page to try again.</Notice>
      )}
      {remove.isError && <Notice>Could not delete the session. Try again.</Notice>}

      {query.isSuccess && !hasSessions && (
        <EmptyBlock title="No measurements yet">
          Tap Measure and fill in what you measured. Use the same tape, in the same spots, every
          time.
        </EmptyBlock>
      )}

      {hasSessions && focus && <FocusMeasurement progress={focus} sessions={sessionsWithFocus} />}

      {hasSessions && (
        <MeasurementTrendPanel sessions={sessions} type={focusType} onTypeChange={setFocusType} />
      )}

      {hasSessions && (
        <Panel title="All measurements, in cm">
          <ProgressTable rows={progress} />
        </Panel>
      )}

      {hasSessions && (
        <Panel title="History">
          <SessionHistory
            sessions={sessions}
            onEdit={(session) => setSheet({ mode: 'edit', session })}
            onDelete={setDeleting}
          />
        </Panel>
      )}

      <p className="m-0 pt-2 text-center text-label">
        <Link to="/data" className="font-medium text-accent">
          Back up or import your data
        </Link>
      </p>

      <Sheet
        open={sheet.mode !== 'closed'}
        title={editing ? `Edit ${formatDate(editing.date)}` : 'Log measurements'}
        onClose={closeSheet}
      >
        <MeasurementForm
          key={editing?.date ?? 'new'}
          sessions={sessions}
          today={today}
          editing={editing}
          onDone={closeSheet}
        />
      </Sheet>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this session?"
        confirmLabel="Delete"
        tone="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        {deleting && `All measurements from ${formatDate(deleting.date)} will be removed.`}
      </ConfirmDialog>
    </main>
  )
}
