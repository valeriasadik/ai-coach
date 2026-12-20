import { clsx } from 'clsx'

export type SegmentedOption<Value extends string> = { value: Value; label: string }

type SegmentedProps<Value extends string> = {
  /** Read by screen readers as the name of the group. */
  label: string
  options: readonly SegmentedOption<Value>[]
  value: Value
  onChange: (value: Value) => void
}

/** Toggle buttons on a pill track. The selected one is an ink pill. */
export function Segmented<Value extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-line p-1">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={clsx(
              'min-h-9 flex-1 cursor-pointer rounded-full px-3 text-label font-semibold transition duration-150',
              selected ? 'bg-ink text-surface' : 'text-ink-soft hover:text-ink',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
