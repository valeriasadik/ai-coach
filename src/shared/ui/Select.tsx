import { clsx } from 'clsx'
import { useId, type ComponentPropsWithRef } from 'react'

export type SelectOption<Value extends string> = { value: Value; label: string }

type SelectProps<Value extends string> = Omit<
  ComponentPropsWithRef<'select'>,
  'onChange' | 'value'
> & {
  label: string
  options: readonly SelectOption<Value>[]
  value: Value
  onChange: (value: Value) => void
}

/** A native select, so phones show their own picker. Styled like `Field`. */
export function Select<Value extends string>({
  label,
  options,
  value,
  onChange,
  id,
  className,
  ...selectProps
}: SelectProps<Value>) {
  const generatedId = useId()
  const selectId = id ?? generatedId

  return (
    <div className={clsx('flex flex-col gap-1.5 text-left', className)}>
      <label htmlFor={selectId} className="text-label font-medium text-ink-soft">
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value as Value)}
        className="min-h-12 w-full cursor-pointer rounded-control border border-line bg-surface px-3 text-base font-medium text-ink"
        {...selectProps}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
