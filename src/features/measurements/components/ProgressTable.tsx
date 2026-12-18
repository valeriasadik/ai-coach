import { formatShortDate } from '../../../shared/dates/format'
import { DataTable } from '../../../shared/ui/DataTable'
import { MEASUREMENT_INFO } from '../domain/catalog'
import { formatCm, formatCmChange } from '../domain/format'
import type { MeasurementProgress } from '../domain/progress'

function Missing() {
  return (
    <span className="text-ink-soft">
      <span aria-hidden="true">—</span>
      <span className="sr-only">None</span>
    </span>
  )
}

/** Changes are shown in ink: a smaller waist and a bigger glute can both be the goal. */
export function ProgressTable({ rows }: { rows: readonly MeasurementProgress[] }) {
  return (
    <DataTable
      caption="Latest value and change for each measurement"
      columns={[
        {
          key: 'type',
          header: 'Measurement',
          render: (row: MeasurementProgress) => MEASUREMENT_INFO[row.type].label,
        },
        {
          key: 'latest',
          header: 'Latest',
          numeric: true,
          render: (row) => (row.latest ? formatCm(row.latest.valueCm) : <Missing />),
        },
        {
          key: 'previous',
          header: 'vs last',
          numeric: true,
          render: (row) =>
            row.changeSincePrevious === null ? (
              <Missing />
            ) : (
              formatCmChange(row.changeSincePrevious)
            ),
        },
        {
          key: 'start',
          header: 'vs start',
          numeric: true,
          hideOnNarrow: true,
          render: (row) =>
            row.changeSinceStart === null ? <Missing /> : formatCmChange(row.changeSinceStart),
        },
        {
          key: 'date',
          header: 'Taken',
          hideOnNarrow: true,
          render: (row) => (row.latest ? formatShortDate(row.latest.date) : ''),
        },
      ]}
      rows={rows}
      getRowKey={(row) => row.type}
    />
  )
}
