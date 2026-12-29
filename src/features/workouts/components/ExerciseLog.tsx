import { useState } from 'react'
import { Button } from '../../../shared/ui/Button'
import { Field } from '../../../shared/ui/Field'
import { Icon } from '../../../shared/ui/icons'
import { Select } from '../../../shared/ui/Select'
import { exerciseById } from '../domain/exercises'
import { LOAD_UNITS } from '../domain/load'
import { addSet, changeNote, changeSet, changeUnit, removeLastSet } from '../domain/logging'
import type { SessionPoint } from '../domain/timeline'
import type { PlannedExercise } from '../domain/training-plan'
import type { LoggedExercise } from '../domain/workout-session'
import { DemoLink } from './DemoLink'
import { ExerciseHeader } from './ExerciseHeader'
import { SetHeader, SetRow } from './SetRow'

const MAX_NOTE_LENGTH = 300
const UNIT_OPTIONS = LOAD_UNITS.map((unit) => ({ value: unit, label: unit }))

type ExerciseLogProps = {
  planned: PlannedExercise | null
  last: SessionPoint | null
  exercise: LoggedExercise
  onChange: (exercise: LoggedExercise) => void
}

/** One exercise of today's workout, with a row to fill for each set. */
export function ExerciseLog({ planned, last, exercise, onChange }: ExerciseLogProps) {
  const { name } = exerciseById(exercise.exerciseId)

  return (
    <li className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <ExerciseHeader exerciseId={exercise.exerciseId} planned={planned} last={last} />
      {planned?.demoUrl && <DemoLink url={planned.demoUrl} name={name} />}

      <div className="mt-2 flex flex-col gap-2">
        <SetHeader unit={exercise.unit} />
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {exercise.sets.map((set, index) => (
            <SetRow
              // Rows have no identity of their own, and only the last one is ever removed.
              key={index}
              exerciseName={name}
              number={index + 1}
              set={set}
              unit={exercise.unit}
              onChange={(change) => onChange(changeSet(exercise, index, change))}
            />
          ))}
        </ol>
      </div>

      <div className="mt-2 flex gap-2">
        <Button
          compact
          aria-label={`Add a set to ${name}`}
          onClick={() => onChange(addSet(exercise))}
        >
          Add set
        </Button>
        {exercise.sets.length > 1 && (
          <Button
            compact
            aria-label={`Remove the last set of ${name}`}
            onClick={() => onChange(removeLastSet(exercise))}
          >
            Remove last
          </Button>
        )}
      </div>

      <SetupAndNote name={name} exercise={exercise} onChange={onChange} />
    </li>
  )
}

/** Folded: most days nothing here changes. */
function SetupAndNote({
  name,
  exercise,
  onChange,
}: {
  name: string
  exercise: LoggedExercise
  onChange: (exercise: LoggedExercise) => void
}) {
  // The text as typed: what is stored has no spaces at the ends.
  const [note, setNote] = useState(exercise.note ?? '')

  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 text-label font-medium text-ink-soft">
        Unit, machine and note
        <span className="sr-only"> of {name}</span>
        <span className="transition duration-150 group-open:rotate-180">
          <Icon name="chevronDown" size={18} />
        </span>
      </summary>
      <div className="flex flex-col gap-3 pb-1">
        <Select
          label="Unit"
          options={UNIT_OPTIONS}
          value={exercise.unit}
          onChange={(unit) => onChange(changeUnit(exercise, unit))}
        />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-body">
          <input
            type="checkbox"
            checked={exercise.differentSetup ?? false}
            onChange={(event) =>
              onChange({ ...exercise, differentSetup: event.target.checked || undefined })
            }
            className="size-5 accent-accent"
          />
          Different machine today
        </label>
        <Field
          label="Note"
          value={note}
          maxLength={MAX_NOTE_LENGTH}
          onChange={(event) => {
            setNote(event.target.value)
            onChange(changeNote(exercise, event.target.value))
          }}
        />
      </div>
    </details>
  )
}
