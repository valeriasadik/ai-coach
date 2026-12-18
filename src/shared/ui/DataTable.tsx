import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export type DataTableColumn<Row> = {
  key: string
  header: string
  render: (row: Row) => ReactNode
  /** Mono face, tabular figures. */
  numeric?: boolean
  /** Supporting detail: hidden on phones rather than shrinking every column. */
  hideOnNarrow?: boolean
  /** Visually hidden header, for columns of buttons. */
  hideHeader?: boolean
}

type DataTableProps<Row> = {
  caption: string
  columns: readonly DataTableColumn<Row>[]
  rows: readonly Row[]
  getRowKey: (row: Row) => string
  isHighlighted?: (row: Row) => boolean
}

/** Left-aligned so a column of numbers can be scanned. */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  isHighlighted,
}: DataTableProps<Row>) {
  return (
    <table className="w-full border-collapse text-left tabular-nums">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {columns.map((column) => (
            <th
              key={column.key}
              scope="col"
              className={clsx(
                'border-b-2 border-ink pr-3 pb-1.5 text-tag font-bold tracking-label uppercase',
                column.hideOnNarrow && 'hidden sm:table-cell',
              )}
            >
              <span className={clsx(column.hideHeader && 'sr-only')}>{column.header}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={getRowKey(row)} className={clsx(isHighlighted?.(row) && 'bg-yellow')}>
            {columns.map((column) => (
              <td
                key={column.key}
                className={clsx(
                  'border-b border-bone py-2 pr-3 text-sm whitespace-nowrap',
                  column.numeric && 'font-num text-base font-semibold',
                  column.hideOnNarrow && 'hidden sm:table-cell',
                )}
              >
                {column.render(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
