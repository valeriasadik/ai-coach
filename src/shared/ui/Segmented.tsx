import { clsx } from 'clsx'

export type SegmentedOption<Value extends string> = { value: Value; label: string }

type SegmentedProps<Value extends string> = {
  /** Read by screen readers as the name of the group. */
  label: string
  options: readonly SegmentedOption<Value>[]
  value: Value
  onChange: (value: Value) => void
}

/** A row of toggle buttons sharing borders. The selected one is yellow. */
export function Segmented<Value extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<Value>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex w-fit self-start border-3 border-ink shadow-pressed"
    >
      {options.map((option, index) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={clsx(
              'min-h-10 cursor-pointer px-3 text-xs font-bold tracking-tag uppercase',
              index > 0 && 'border-l-3 border-ink',
              selected ? 'bg-yellow text-ink' : 'bg-paper text-ink hover:bg-blue hover:text-paper',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
