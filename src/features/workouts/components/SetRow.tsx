import type { SetChange } from '../domain/logging'
import {
  loadNumberSchema,
  MAX_LOAD,
  MAX_LOAD_DECIMALS,
  MIN_LOAD,
  type LoadUnit,
} from '../domain/load'
import { MAX_REPS, repsSchema } from '../domain/training-plan'
import type { LoggedSet } from '../domain/workout-session'
import { NumberCell } from './NumberCell'

const LOAD_HINT = `${MIN_LOAD} to ${MAX_LOAD}, up to ${MAX_LOAD_DECIMALS} decimals`
const REPS_HINT = `Whole number, 0 to ${MAX_REPS}`

type SetRowProps = {
  exerciseName: string
  /** Counted from 1. */
  number: number
  set: LoggedSet
  unit: LoadUnit
  onChange: (change: SetChange) => void
}

export function SetRow({ exerciseName, number, set, unit, onChange }: SetRowProps) {
  const label = `${exerciseName}, set ${number}`

  return (
    <li className="flex items-start gap-2">
      <span aria-hidden="true" className="w-6 pt-3 text-label text-ink-soft tabular-nums">
        {number}
      </span>
      <NumberCell
        label={`${label}, load in ${unit}`}
        value={set.value}
        schema={loadNumberSchema}
        hint={LOAD_HINT}
        inputMode="decimal"
        onChange={(value) => onChange({ value })}
      />
      {hasAddOn(unit) && (
        <NumberCell
          label={`${label}, extra kg`}
          value={set.extraKg}
          schema={loadNumberSchema}
          hint={LOAD_HINT}
          inputMode="decimal"
          onChange={(extraKg) => onChange({ extraKg })}
        />
      )}
      <NumberCell
        label={`${label}, reps`}
        value={set.reps}
        schema={repsSchema}
        hint={REPS_HINT}
        inputMode="numeric"
        onChange={(reps) => onChange({ reps })}
      />
    </li>
  )
}

/** The names of the columns. Hidden from screen readers: every input says its own. */
export function SetHeader({ unit }: { unit: LoadUnit }) {
  return (
    <div aria-hidden="true" className="flex gap-2 text-center text-caption text-ink-soft">
      <span className="w-6 text-left">Set</span>
      <span className="flex-1">{unit}</span>
      {hasAddOn(unit) && <span className="flex-1">+ kg</span>}
      <span className="flex-1">reps</span>
    </div>
  )
}

/** Only plate machines have a small weight to add on top. */
function hasAddOn(unit: LoadUnit): boolean {
  return unit === 'plates'
}
