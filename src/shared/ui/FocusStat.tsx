import type { ReactNode } from 'react'

type FocusStatProps = {
  label: string
  /** The number, already formatted, without its unit. */
  value: string
  unit?: string
  /** One line of context under the number. */
  detail?: ReactNode
}

/** The one big number a card exists to show. */
export function FocusStat({ label, value, unit, detail }: FocusStatProps) {
  return (
    <div>
      <p className="m-0 text-label font-medium text-ink-soft">{label}</p>
      <p className="m-0 mt-1.5 text-focus leading-none font-semibold tracking-focus tabular-nums">
        {value}
        {unit && <span className="text-xl font-medium text-ink-soft"> {unit}</span>}
      </p>
      {detail && <p className="m-0 mt-2.5 text-body tabular-nums">{detail}</p>}
    </div>
  )
}
