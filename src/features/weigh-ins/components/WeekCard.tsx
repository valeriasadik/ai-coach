import { useId, useState } from 'react'
import { formatShortDate } from '../../../shared/dates/format'
import type { IsoDate } from '../../../shared/dates/iso-date'
import { Button } from '../../../shared/ui/Button'
import { DataTable } from '../../../shared/ui/DataTable'
import { Tag } from '../../../shared/ui/Tag'
import { DAYS_PER_WEEK } from '../domain/constants'
import { weekDays } from '../domain/dates'
import { formatChange, formatKg, formatWeekRange } from '../domain/format'
import type { WeekSummary, WeighIn } from '../domain/types'

type WeekCardProps = {
  summary: WeekSummary
  today: IsoDate
  onEdit: (entry: WeighIn) => void
  onDelete: (entry: WeighIn) => void
}

type DayRow = { date: IsoDate; entry: WeighIn | null }

export function WeekCard({ summary, today, onEdit, onDelete }: WeekCardProps) {
  const range = formatWeekRange(summary.weekStart)
  // The current week opens with its days; older weeks stay folded so the list stays short.
  const [showDays, setShowDays] = useState(summary.isPartial)
  const daysId = useId()

  return (
    <section aria-label={`Week of ${range}`} className="rounded-card bg-surface p-5">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h3 className="m-0 text-body font-semibold">{range}</h3>
          <p className="m-0 mt-0.5 flex items-center gap-2 text-label text-ink-soft">
            {summary.daysLogged} of {DAYS_PER_WEEK} days
            {summary.isPartial && <Tag variant="accent">So far</Tag>}
          </p>
        </div>
        {summary.averageKg === null ? (
          <p className="m-0 text-label text-ink-soft">No entries</p>
        ) : (
          <div className="text-right tabular-nums">
            <p className="m-0 text-body font-semibold">{formatKg(summary.averageKg)}</p>
            <p className="m-0 mt-0.5 text-label text-ink-soft">
              {summary.changeKg === null
                ? 'Not enough data to compare'
                : `${formatChange(summary.changeKg)} vs last week`}
            </p>
          </div>
        )}
      </header>

      {summary.averageKg !== null && (
        <button
          type="button"
          aria-expanded={showDays}
          aria-controls={daysId}
          onClick={() => setShowDays(!showDays)}
          className="mt-2 min-h-11 cursor-pointer rounded-control text-label font-semibold text-accent"
        >
          {showDays ? 'Hide days' : 'Show days'}
        </button>
      )}

      {summary.averageKg !== null && showDays && (
        <div id={daysId} className="mt-1">
          <DataTable
            caption={`Weigh-ins for ${range}`}
            columns={[
              { key: 'day', header: 'Day', render: (row: DayRow) => formatShortDate(row.date) },
              {
                key: 'weight',
                header: 'Weight',
                numeric: true,
                render: (row) =>
                  row.entry ? (
                    formatKg(row.entry.weightKg)
                  ) : (
                    <span className="font-normal text-ink-soft">
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">No entry</span>
                    </span>
                  ),
              },
              {
                key: 'actions',
                header: 'Actions',
                numeric: true,
                hideHeader: true,
                render: (row) =>
                  row.entry && <RowActions entry={row.entry} onEdit={onEdit} onDelete={onDelete} />,
              },
            ]}
            rows={dayRows(summary, today)}
            getRowKey={(row) => row.date}
          />
        </div>
      )}
    </section>
  )
}

function RowActions({
  entry,
  onEdit,
  onDelete,
}: {
  entry: WeighIn
  onEdit: (entry: WeighIn) => void
  onDelete: (entry: WeighIn) => void
}) {
  const day = formatShortDate(entry.date)
  return (
    <div className="flex justify-end gap-1.5">
      <Button compact aria-label={`Edit ${day}`} onClick={() => onEdit(entry)}>
        Edit
      </Button>
      <Button compact aria-label={`Delete ${day}`} onClick={() => onDelete(entry)}>
        Delete
      </Button>
    </div>
  )
}

/** One row per day, so missing days show as gaps. Days after today are left out. */
function dayRows(summary: WeekSummary, today: IsoDate): DayRow[] {
  const byDate = new Map(summary.entries.map((entry) => [entry.date, entry]))
  return weekDays(summary.weekStart)
    .filter((date) => date <= today)
    .map((date) => ({ date, entry: byDate.get(date) ?? null }))
}
