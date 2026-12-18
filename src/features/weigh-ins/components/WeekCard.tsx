import { DAYS_PER_WEEK } from '../domain/constants'
import { weekDays } from '../domain/dates'
import { formatChange, formatKg, formatWeekRange } from '../domain/format'
import type { WeekSummary, WeighIn } from '../domain/types'
import { formatShortDate } from '../../../shared/dates/format'
import type { IsoDate } from '../../../shared/dates/iso-date'
import { Button } from '../../../shared/ui/Button'
import { DataTable } from '../../../shared/ui/DataTable'
import { Panel } from '../../../shared/ui/Panel'
import { Tag } from '../../../shared/ui/Tag'

type WeekCardProps = {
  summary: WeekSummary
  today: IsoDate
  onEdit: (entry: WeighIn) => void
  onDelete: (entry: WeighIn) => void
}

type DayRow = { date: IsoDate; entry: WeighIn | null }

export function WeekCard({ summary, today, onEdit, onDelete }: WeekCardProps) {
  const range = formatWeekRange(summary.weekStart)

  return (
    <Panel
      title={range}
      aria-label={`Week of ${range}`}
      aside={
        <div className="flex gap-2">
          {summary.isPartial && <Tag variant="blue">So far</Tag>}
          <Tag>
            {summary.daysLogged} of {DAYS_PER_WEEK} days
          </Tag>
        </div>
      }
    >
      {summary.averageKg === null ? (
        <p className="m-0 text-sm text-ink-soft">No entries</p>
      ) : (
        <>
          <WeekHeadline summary={summary} averageKg={summary.averageKg} />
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
                    <span className="text-ink-soft">
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">No entry</span>
                    </span>
                  ),
              },
              {
                key: 'actions',
                header: 'Actions',
                hideHeader: true,
                render: (row) =>
                  row.entry && <RowActions entry={row.entry} onEdit={onEdit} onDelete={onDelete} />,
              },
            ]}
            rows={dayRows(summary, today)}
            getRowKey={(row) => row.date}
          />
        </>
      )}
    </Panel>
  )
}

function WeekHeadline({ summary, averageKg }: { summary: WeekSummary; averageKg: number }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <p className="m-0">
        <span className="block text-xs font-bold tracking-label uppercase">
          {summary.isPartial ? 'Average so far' : 'Average'}
        </span>
        <span className="font-num text-readout font-semibold tabular-nums">
          {formatKg(averageKg)}
        </span>
      </p>
      <p className="m-0 text-sm">
        {summary.changeKg === null ? (
          <span className="text-ink-soft">Not enough data to compare with the previous week</span>
        ) : (
          <>
            <span className="font-num font-semibold">{formatChange(summary.changeKg)}</span> vs
            previous week
          </>
        )}
      </p>
    </div>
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
