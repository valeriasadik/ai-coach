import { useState } from 'react'
import { Link } from 'react-router'
import { Panel } from '../../../shared/ui/Panel'
import { Tag } from '../../../shared/ui/Tag'
import { exerciseById, type ExerciseId } from '../domain/exercises'
import { exercisesFor, roleOf } from '../domain/muscle-map'
import { MUSCLE_LABELS, type Muscle } from '../domain/muscles'
import type { TrainingPlan } from '../domain/training-plan'
import { BodyFigure } from './BodyFigure'

type MusclesPanelProps = { exerciseId: ExerciseId; plan: TrainingPlan | null }

/** What an exercise trains, and what else in the plan trains the same. */
export function MusclesPanel({ exerciseId, plan }: MusclesPanelProps) {
  const exercise = exerciseById(exerciseId)
  const [selected, setSelected] = useState<Muscle | null>(null)

  return (
    <Panel title="Muscles">
      <BodyFigure
        roleOf={(muscle) => roleOf(muscle, exercise)}
        selected={selected}
        onSelect={setSelected}
      />
      <div className="mt-4 flex flex-col gap-3">
        <MuscleList
          title="Main"
          muscles={exercise.primary}
          selected={selected}
          onSelect={setSelected}
        />
        {exercise.secondary.length > 0 && (
          <MuscleList
            title="Helping"
            muscles={exercise.secondary}
            selected={selected}
            onSelect={setSelected}
          />
        )}
      </div>
      <div aria-live="polite" className="mt-4 border-t border-line pt-4">
        {selected ? (
          <TrainedByList muscle={selected} current={exerciseId} plan={plan} />
        ) : (
          <p className="m-0 text-sm text-ink-soft">
            Tap a muscle to see which exercises of your plan train it.
          </p>
        )}
      </div>
      <p className="m-0 mt-4 text-caption text-ink-soft">General anatomy, not measured on you.</p>
    </Panel>
  )
}

type MuscleListProps = {
  title: string
  muscles: readonly Muscle[]
  selected: Muscle | null
  onSelect: (muscle: Muscle) => void
}

/** The same as the figure in words, with targets big enough for a thumb. */
function MuscleList({ title, muscles, selected, onSelect }: MuscleListProps) {
  return (
    <div role="group" aria-label={`${title} muscles`} className="flex items-baseline gap-3">
      <span className="w-14 shrink-0 text-label font-medium text-ink-soft">{title}</span>
      <div className="flex flex-wrap gap-2">
        {muscles.map((muscle) => (
          <button
            key={muscle}
            type="button"
            aria-pressed={muscle === selected}
            onClick={() => onSelect(muscle)}
            className="min-h-11 cursor-pointer rounded-full border border-line px-4 text-label font-semibold text-ink aria-pressed:border-ink"
          >
            {MUSCLE_LABELS[muscle]}
          </button>
        ))}
      </div>
    </div>
  )
}

type TrainedByListProps = { muscle: Muscle; current: ExerciseId; plan: TrainingPlan | null }

function TrainedByList({ muscle, current, plan }: TrainedByListProps) {
  const trainedBy = exercisesFor(muscle, plan)

  return (
    <>
      <h3 className="m-0 text-body font-semibold">{MUSCLE_LABELS[muscle]}</h3>
      {trainedBy.length === 0 ? (
        <p className="m-0 mt-1 text-sm text-ink-soft">No exercise of your plan trains it.</p>
      ) : (
        <ul className="m-0 mt-1 list-none p-0">
          {trainedBy.map(({ exerciseId, role }) => (
            <li key={exerciseId} className="flex min-h-11 items-center justify-between gap-3">
              {exerciseId === current ? (
                <span className="text-sm">{exerciseById(exerciseId).name} (this one)</span>
              ) : (
                <Link
                  to={`/workouts/exercises/${exerciseId}`}
                  className="flex min-h-11 items-center text-sm font-medium text-accent"
                >
                  {exerciseById(exerciseId).name}
                </Link>
              )}
              <Tag variant={role === 'main' ? 'accent' : 'neutral'}>
                {role === 'main' ? 'Main' : 'Helps'}
              </Tag>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
