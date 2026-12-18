import { useRef, useState } from 'react'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Notice } from '../../shared/ui/Notice'
import { Panel } from '../../shared/ui/Panel'
import { WeekCard } from './components/WeekCard'
import { WeightChartPanel } from './components/WeightChartPanel'
import { WeighInForm } from './components/WeighInForm'
import { formatDate } from '../../shared/dates/format'
import { useToday } from '../../shared/dates/useToday'
import { formatKg } from './domain/format'
import { summarizeWeeks } from './domain/summary'
import type { WeighIn } from './domain/types'
import { useRemoveWeighIn, useWeighInsQuery } from './hooks/useWeighIns'

export function WeighInsPage() {
  const today = useToday()
  const query = useWeighInsQuery()
  const remove = useRemoveWeighIn()
  const [editing, setEditing] = useState<WeighIn | null>(null)
  const [deleting, setDeleting] = useState<WeighIn | null>(null)
  const formRef = useRef<HTMLElement>(null)

  const entries = query.data ?? []
  // Derived during render: the entries are the state, the weeks are a view of them.
  const weeks = summarizeWeeks(entries, today)

  function startEditing(entry: WeighIn) {
    setEditing(entry)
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
      <h1 className="m-0 font-display text-title leading-none uppercase">Weigh-ins</h1>

      <Panel ref={formRef} title={editing ? `Edit ${formatDate(editing.date)}` : 'Log weight'}>
        <WeighInForm
          key={editing?.date ?? 'new'}
          entries={entries}
          today={today}
          editing={editing}
          onDone={() => setEditing(null)}
        />
      </Panel>

      {query.isError && (
        <Notice>Could not load your weigh-ins. Reload the page to try again.</Notice>
      )}
      {remove.isError && <Notice>Could not delete the entry. Try again.</Notice>}

      {query.isSuccess && entries.length === 0 && (
        <EmptyBlock title="No weigh-ins yet">
          Log your weight above. Once a day, ideally at the same time, is enough.
        </EmptyBlock>
      )}

      {entries.length > 0 && <WeightChartPanel weeks={weeks} />}

      {weeks.length > 0 && (
        <section aria-label="History" className="flex flex-col gap-6">
          {weeks.map((week) => (
            <WeekCard
              key={week.weekStart}
              summary={week}
              today={today}
              onEdit={startEditing}
              onDelete={setDeleting}
            />
          ))}
        </section>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this weigh-in?"
        confirmLabel="Delete"
        tone="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      >
        {deleting &&
          `${formatKg(deleting.weightKg)} on ${formatDate(deleting.date)} will be removed.`}
      </ConfirmDialog>
    </main>
  )
}
