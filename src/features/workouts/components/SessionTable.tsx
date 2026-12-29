import { DataTable } from '../../../shared/ui/DataTable'
import { formatLoad } from '../domain/load'
import { formatWhen, type SessionPoint } from '../domain/timeline'

/** Every session of one exercise, newest first, with everything that was written down. */
export function SessionTable({ timeline }: { timeline: readonly SessionPoint[] }) {
  return (
    <DataTable
      caption="Sessions"
      columns={[
        {
          key: 'when',
          header: 'Session',
          render: (point: SessionPoint) => (
            <>
              <span className="block first-letter:uppercase">{formatWhen(point.when)}</span>
              {describeDetails(point).map((detail) => (
                <span
                  key={detail}
                  className="block max-w-note text-caption whitespace-normal text-ink-soft"
                >
                  {detail}
                </span>
              ))}
            </>
          ),
        },
        { key: 'load', header: 'Load', numeric: true, render: (point) => formatLoad(point.load) },
        {
          key: 'reps',
          header: 'Reps',
          numeric: true,
          render: (point) => point.reps.join(', ') || '–',
        },
      ]}
      rows={[...timeline].reverse()}
      getRowKey={(point) => formatWhen(point.when)}
    />
  )
}

function describeDetails({ differentSetup, otherSets, note }: SessionPoint): string[] {
  const details: string[] = []
  if (differentSetup) details.push('Different machine')
  if (otherSets.length > 0) {
    const sets = otherSets.map(({ load, reps }) => `${formatLoad(load)} × ${reps}`)
    details.push(`Also ${sets.join(', ')}`)
  }
  if (note) details.push(note)
  return details
}
