import { lazy, Suspense, useState } from 'react'
import { FocusStat } from '../../../shared/ui/FocusStat'
import { Panel } from '../../../shared/ui/Panel'
import { Segmented } from '../../../shared/ui/Segmented'
import { chartTheme } from '../../../styles/chart-theme'
import { comparable, describeChange, plotOf, unitsOf } from '../domain/evolution'
import { exerciseById, type ExerciseId } from '../domain/exercises'
import { formatLoad } from '../domain/load'
import { formatWhen, type SessionPoint } from '../domain/timeline'

const LoadChart = lazy(() => import('./LoadChart'))

/** A line needs at least two points. */
const MIN_POINTS_FOR_CHART = 2

type EvolutionPanelProps = {
  exerciseId: ExerciseId
  /** At least one session. */
  timeline: readonly SessionPoint[]
}

/** How the load of one exercise has changed, one unit at a time. */
export function EvolutionPanel({ exerciseId, timeline }: EvolutionPanelProps) {
  const { name, loadMeaning } = exerciseById(exerciseId)
  const units = unitsOf(timeline)
  const [unit, setUnit] = useState(units[0])

  const isAssistance = loadMeaning === 'assistance'
  const usual = comparable(timeline, unit)
  const plot = plotOf(timeline, unit)
  const last = usual.at(-1) ?? plot.points[plot.points.length - 1]
  const change = describeChange(usual, loadMeaning)
  const [value, ...unitWords] = formatLoad(last.load).split(' ')
  const hasElsewhere = plot.points.some((point) => point.differentSetup)

  return (
    <Panel title="Evolution">
      {units.length > 1 && (
        <div className="mb-4">
          <Segmented
            label="Unit"
            options={units.map((option) => ({ value: option, label: option }))}
            value={unit}
            onChange={setUnit}
          />
        </div>
      )}
      <FocusStat
        label={`${isAssistance ? 'Last assistance' : 'Last load'}, ${formatWhen(last.when)}`}
        value={value}
        unit={unitWords.join(' ')}
        detail={
          change && (
            <>
              {change.load}
              {change.reps && <span className="block text-label text-ink-soft">{change.reps}</span>}
            </>
          )
        }
      />
      {plot.points.length < MIN_POINTS_FOR_CHART ? (
        <p className="m-0 mt-4 text-sm text-ink-soft">
          The chart needs at least two sessions in {unit}.
        </p>
      ) : (
        <>
          <p className="m-0 mt-6 mb-2 text-caption text-ink-soft">
            {isAssistance ? `Assistance in ${unit}. Less is harder.` : `Load in ${unit}`}
          </p>
          <Suspense fallback={<div className="h-55" aria-hidden="true" />}>
            <LoadChart
              plot={plot}
              label={`Chart of ${name}, ${isAssistance ? 'assistance' : 'load'} in ${unit} per session`}
            />
          </Suspense>
          <ul className="m-0 mt-3 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-caption text-ink-soft">
            {usual.length > 0 && <LegendItem stroke={chartTheme.accent}>Usual machine</LegendItem>}
            {hasElsewhere && (
              <LegendItem stroke={chartTheme.inkSoft}>Different machine, not compared</LegendItem>
            )}
            <li>
              {plot.breakAt === null
                ? 'Numbers are sessions without a date.'
                : 'Before the dashed line, sessions without a date.'}
            </li>
          </ul>
        </>
      )}
    </Panel>
  )
}

function LegendItem({ stroke, children }: { stroke: string; children: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <svg aria-hidden="true" width={12} height={12} viewBox="0 0 12 12">
        <circle cx={6} cy={6} r={4.5} fill={chartTheme.surface} stroke={stroke} strokeWidth={2} />
      </svg>
      {children}
    </li>
  )
}
