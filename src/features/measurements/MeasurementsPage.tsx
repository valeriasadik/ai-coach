import { useRef, useState } from 'react'
import { formatDate } from '../../shared/dates/format'
import { useToday } from '../../shared/dates/useToday'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { MeasurementForm } from './components/MeasurementForm'
import { MeasurementTrendPanel } from './components/MeasurementTrendPanel'
import { NextSession } from './components/NextSession'
import { ProgressTable } from './components/ProgressTable'
import { SessionHistory } from './components/SessionHistory'
import { summarizeProgress } from './domain/progress'
import { nextSessionDue } from './domain/schedule'
import type { MeasurementSession } from './domain/types'
import { useMeasurementsQuery, useRemoveMeasurement } from './hooks/useMeasurements'

export function MeasurementsPage() {
  const today = useToday()
  const query = useMeasurementsQuery()
  const remove = useRemoveMeasurement()
  const [editing, setEditing] = useState<MeasurementSession | null>(null)
  const [deleting, setDeleting] = useState<MeasurementSession | null>(null)
  const formRef = useRef<HTMLElement>(null)

  const sessions = query.data ?? []
  const hasSessions = sessions.length > 0

  function startEditing(session: MeasurementSession) {
    setEditing(session)
    formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }

  function confirmDelete() {
    if (!deleting) return
    remove.mutate(deleting.date)
    if (editing?.date === deleting.date) setEditing(null)
    setDeleting(null)
  }

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-8 px-6 pt-10 pb-20">
      <div className="flex flex-col gap-4">
        <h1 className="m-0 font-display text-title leading-none uppercase">Measurements</h1>
        {query.isSuccess && <NextSession next={nextSessionDue(sessions, today)} />}
      </div>

      {query.isError && (
        <Notice>Could not load your measurements. Reload the page to try again.</Notice>
      )}
      {remove.isError && <Notice>Could not delete the session. Try again.</Notice>}

      {hasSessions && (
        <Panel title="Progress">
          <ProgressTable rows={summarizeProgress(sessions)} />
        </Panel>
      )}

      {hasSessions && <MeasurementTrendPanel sessions={sessions} />}

      <Panel
        ref={formRef}
        title={editing ? `Edit ${formatDate(editing.date)}` : 'Log measurements'}
      >
        <MeasurementForm
          key={editing?.date ?? 'new'}
          sessions={sessions}
          today={today}
          editing={editing}
          onDone={() => setEditing(null)}
        />
      </Panel>

      {query.isSuccess && !hasSessions && (
        <EmptyBlock title="No measurements yet">
          Fill in what you measured above. Use the same tape, in the same spots, every time.
        </EmptyBlock>
      )}

      {hasSessions && (
        <Panel title="History">
          <SessionHistory sessions={sessions} onEdit={startEditing} onDelete={setDeleting} />
        </Panel>
      )}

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
