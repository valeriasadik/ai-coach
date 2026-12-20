import { clsx } from 'clsx'
import { useId, type ComponentPropsWithRef } from 'react'

type FieldProps = ComponentPropsWithRef<'input'> & {
  label: string
  /** A short instruction under the label, such as where to put the tape. */
  hint?: string
  error?: string
  /** Numbers use tabular figures and a larger size. */
  numeric?: boolean
  /**
   * For fields in a multi-column grid: the field takes three rows of the
   * parent grid (label, hint, input) through CSS subgrid, so inputs in the
   * same row line up even when one hint wraps onto two lines.
   */
  alignInGrid?: boolean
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
  alignInGrid = false,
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
    <div
      className={clsx(
        'text-left',
        alignInGrid ? 'row-span-3 grid grid-rows-subgrid gap-y-1.5' : 'flex flex-col gap-1.5',
        className,
      )}
    >
      <label htmlFor={inputId} className="text-label font-medium text-ink-soft">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="m-0 -mt-1 text-caption text-ink-soft">
          {hint}
        </p>
      ) : (
        // Keeps the input in the third row of the subgrid.
        alignInGrid && <span aria-hidden="true" />
      )}
      <div className="flex flex-col gap-1.5">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={clsx(
            'min-h-12 w-full rounded-control border bg-surface px-3.5 text-base text-ink',
            numeric && 'font-semibold tabular-nums',
            error ? 'border-danger' : 'border-line',
          )}
          {...inputProps}
        />
        {error && (
          <p id={errorId} className="m-0 text-label font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
