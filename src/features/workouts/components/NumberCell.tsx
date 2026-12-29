import { clsx } from 'clsx'
import { useId, useState } from 'react'
import type { z } from 'zod'
import { parseDecimalInput } from '../../../shared/numbers/decimal-input'

type NumberCellProps = {
  /** Read by screen readers: the visible header is shared by the whole column. */
  label: string
  value: number | undefined
  schema: z.ZodType<number>
  /** Shown when the text is not a valid number, for example "0 to 100". */
  hint: string
  inputMode: 'decimal' | 'numeric'
  /** Called with every valid number while typing, and with `undefined` when emptied. */
  onChange: (value: number | undefined) => void
}

/**
 * A number in a row of the log. What is being typed stays here as text, so
 * "47," does not lose its comma and a wrong number is never saved.
 */
export function NumberCell({ label, value, schema, hint, inputMode, onChange }: NumberCellProps) {
  const errorId = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [showError, setShowError] = useState(false)

  function handleChange(text: string) {
    setDraft(text)
    setShowError(false)
    const typed = readNumber(text, schema)
    if (typed.valid) onChange(typed.value)
  }

  function handleBlur() {
    if (draft === null) return
    if (readNumber(draft, schema).valid) setDraft(null)
    else setShowError(true)
  }

  return (
    <div className="min-w-0 flex-1">
      <input
        aria-label={label}
        aria-invalid={showError || undefined}
        aria-describedby={showError ? errorId : undefined}
        inputMode={inputMode}
        autoComplete="off"
        value={draft ?? value ?? ''}
        onChange={(event) => handleChange(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={handleBlur}
        className={clsx(
          'min-h-12 w-full rounded-control border bg-surface px-2 text-center text-base font-semibold text-ink tabular-nums',
          showError ? 'border-danger' : 'border-line',
        )}
      />
      {showError && (
        <p id={errorId} className="m-0 mt-1 text-caption font-medium text-danger">
          {hint}
        </p>
      )}
    </div>
  )
}

type Typed = { valid: true; value: number | undefined } | { valid: false }

function readNumber(text: string, schema: z.ZodType<number>): Typed {
  if (text.trim() === '') return { valid: true, value: undefined }
  const result = schema.safeParse(parseDecimalInput(text))
  return result.success ? { valid: true, value: result.data } : { valid: false }
}
