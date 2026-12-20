import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export type DataTableColumn<Row> = {
  key: string
  header: string
  render: (row: Row) => ReactNode
  /** Right-aligned, tabular figures. */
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
                'pb-2 text-caption font-medium text-ink-soft',
                column.numeric ? 'pl-3 text-right' : 'pr-3',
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
          <tr
            key={getRowKey(row)}
            className={clsx('border-t border-line', isHighlighted?.(row) && 'bg-accent-soft')}
          >
            {columns.map((column) => (
              <td
                key={column.key}
                className={clsx(
                  'py-2.5 text-sm whitespace-nowrap',
                  column.numeric ? 'pl-3 text-right font-semibold' : 'pr-3',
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
