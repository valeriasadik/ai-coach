import { clsx } from 'clsx'
import { useId, type ComponentPropsWithRef } from 'react'

type FieldProps = ComponentPropsWithRef<'input'> & {
  label: string
  /** A short instruction under the label, such as where to put the tape. */
  hint?: string
  error?: string
  /** Numbers use the mono face with tabular figures. */
  numeric?: boolean
}

/**
 * A labelled input. Accepts everything an `<input>` does, including the
 * `ref` and handlers from React Hook Form's `register`.
 */
export function Field({
  label,
  hint,
  error,
  numeric = false,
  id,
  className,
  ...inputProps
}: FieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={clsx('flex flex-col gap-1.5 text-left', className)}>
      <label htmlFor={inputId} className="text-xs font-bold tracking-label uppercase">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="m-0 -mt-1 text-xs text-ink-soft">
          {hint}
        </p>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={clsx(
          'min-h-12 w-full border-3 border-ink bg-paper px-3 text-base text-ink',
          numeric && 'font-num font-semibold tabular-nums',
          error && 'outline-3 outline-red',
        )}
        {...inputProps}
      />
      {error && (
        <p
          id={errorId}
          className="m-0 border-3 border-ink bg-red px-3 py-1.5 text-sm font-semibold"
        >
          {error}
        </p>
      )}
    </div>
  )
}
