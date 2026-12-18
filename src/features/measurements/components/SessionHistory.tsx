import { formatDate } from '../../../shared/dates/format'
import { Button } from '../../../shared/ui/Button'
import { DataTable } from '../../../shared/ui/DataTable'
import { MEASUREMENT_TYPES, type MeasurementSession } from '../domain/types'

type SessionHistoryProps = {
  sessions: readonly MeasurementSession[]
  onEdit: (session: MeasurementSession) => void
  onDelete: (session: MeasurementSession) => void
}

/** Sessions newest first, with how many of the eleven were taken. */
export function SessionHistory({ sessions, onEdit, onDelete }: SessionHistoryProps) {
  const newestFirst = [...sessions].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <DataTable
      caption="Measurement sessions"
      columns={[
        { key: 'date', header: 'Date', render: (row: MeasurementSession) => formatDate(row.date) },
        {
          key: 'count',
          header: 'Taken',
          numeric: true,
          render: (row) => `${Object.keys(row.values).length}/${MEASUREMENT_TYPES.length}`,
        },
        {
          key: 'actions',
          header: 'Actions',
          hideHeader: true,
          render: (row) => (
            <div className="flex justify-end gap-1.5">
              <Button
                compact
                aria-label={`Edit ${formatDate(row.date)}`}
                onClick={() => onEdit(row)}
              >
                Edit
              </Button>
              <Button
                compact
                aria-label={`Delete ${formatDate(row.date)}`}
                onClick={() => onDelete(row)}
              >
                Delete
              </Button>
            </div>
          ),
        },
      ]}
      rows={newestFirst}
      getRowKey={(row) => row.date}
    />
  )
}
