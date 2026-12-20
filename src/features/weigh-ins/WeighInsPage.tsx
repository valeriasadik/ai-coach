import { Link } from 'react-router'
import { useState } from 'react'
import { formatDate } from '../../shared/dates/format'
import { useToday } from '../../shared/dates/useToday'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { EmptyBlock } from '../../shared/ui/EmptyBlock'
import { Icon } from '../../shared/ui/icons'
import { Notice } from '../../shared/ui/Notice'
import { SectionTitle } from '../../shared/ui/Panel'
import { Sheet } from '../../shared/ui/Sheet'
import { ThisWeekCard } from './components/ThisWeekCard'
import { WeekCard } from './components/WeekCard'
import { WeightChartPanel } from './components/WeightChartPanel'
import { WeighInForm } from './components/WeighInForm'
import { formatKg } from './domain/format'
import { summarizeWeeks } from './domain/summary'
import type { WeighIn } from './domain/types'
import { useRemoveWeighIn, useWeighInsQuery } from './hooks/useWeighIns'

/** The sheet is closed, open to log a new weigh-in, or open to edit one. */
type SheetState = { mode: 'closed' } | { mode: 'new' } | { mode: 'edit'; entry: WeighIn }

export function WeighInsPage() {
  const today = useToday()
  const query = useWeighInsQuery()
  const remove = useRemoveWeighIn()
  const [sheet, setSheet] = useState<SheetState>({ mode: 'closed' })
  const [deleting, setDeleting] = useState<WeighIn | null>(null)

  const entries = query.data ?? []
  // Derived during render: the entries are the state, the weeks are a view of them.
  const weeks = summarizeWeeks(entries, today)
  const latestWeek = weeks.find((week) => week.averageKg !== null)
  const editing = sheet.mode === 'edit' ? sheet.entry : null
  const closeSheet = () => setSheet({ mode: 'closed' })

  function confirmDelete() {
    if (!deleting) return
    remove.mutate(deleting.date)
    setDeleting(null)
  }

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-8 pb-10 sm:pt-10">
      <header className="flex items-center justify-between gap-4">
        <h1 className="m-0 text-title font-bold tracking-title">Weight</h1>
        <Button
          variant="primary"
          className="rounded-full"
          onClick={() => setSheet({ mode: 'new' })}
        >
          <Icon name="plus" size={18} />
          Log
        </Button>
      </header>

      {query.isError && (
        <Notice>Could not load your weigh-ins. Reload the page to try again.</Notice>
      )}
      {remove.isError && <Notice>Could not delete the entry. Try again.</Notice>}

      {query.isSuccess && entries.length === 0 && (
        <EmptyBlock title="No weigh-ins yet">
          Tap Log to add your first weight. Once a day is enough.
        </EmptyBlock>
      )}

      {latestWeek?.averageKg != null && (
        <ThisWeekCard week={{ ...latestWeek, averageKg: latestWeek.averageKg }} />
      )}

      {entries.length > 0 && <WeightChartPanel weeks={weeks} />}

      {weeks.length > 0 && (
        <section aria-label="History" className="mt-2 flex flex-col gap-3">
          <SectionTitle>Recent weeks</SectionTitle>
          {weeks.map((week) => (
            <WeekCard
              key={week.weekStart}
              summary={week}
              today={today}
              onEdit={(entry) => setSheet({ mode: 'edit', entry })}
              onDelete={setDeleting}
            />
          ))}
        </section>
      )}

      <p className="m-0 pt-2 text-center text-label">
        <Link to="/data" className="font-medium text-accent">
          Back up or import your data
        </Link>
      </p>

      <Sheet
        open={sheet.mode !== 'closed'}
        title={editing ? `Edit ${formatDate(editing.date)}` : 'Log weight'}
        onClose={closeSheet}
      >
        <WeighInForm
          key={editing?.date ?? 'new'}
          entries={entries}
          today={today}
          editing={editing}
          onDone={closeSheet}
        />
      </Sheet>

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
