import { useState } from 'react'
import { Button } from '../../../shared/ui/Button'
import { Field } from '../../../shared/ui/Field'
import { MAX_HEIGHT_CM, MIN_HEIGHT_CM } from '../domain/units'

type Props = {
  height: number | null
  onChange: (cm: number | null) => void
}

/** Asked once: with a height, the replay speaks in cm and m/s. */
export function HeightSetting({ height, onChange }: Props) {
  const [editing, setEditing] = useState(height === null)
  const [text, setText] = useState(height ? String(height) : '')
  const value = Number(text.replace(',', '.'))
  const valid = value >= MIN_HEIGHT_CM && value <= MAX_HEIGHT_CM

  if (!editing && height !== null) {
    return (
      <p className="m-0 flex items-center justify-between gap-3 text-label text-ink-soft">
        <span>Your height: {height} cm, for cm and m/s</span>
        <Button compact onClick={() => setEditing(true)}>
          Change
        </Button>
      </p>
    )
  }

  return (
    <form
      className="flex items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!valid) return
        onChange(Math.round(value))
        setEditing(false)
      }}
    >
      <Field
        className="flex-1"
        label="Your height (cm)"
        hint="Turns the replay's numbers into cm and m/s."
        inputMode="numeric"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={text !== '' && !valid ? `Enter ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm.` : undefined}
      />
      <Button type="submit" disabled={!valid} className="mb-0.5">
        Save
      </Button>
    </form>
  )
}
