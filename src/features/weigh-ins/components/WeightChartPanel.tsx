import { lazy, Suspense, useState } from 'react'
import { Panel } from '../../../shared/ui/Panel'
import { Segmented } from '../../../shared/ui/Segmented'
import { buildChartPoints, CHART_RANGES, weeksInRange, type ChartRange } from '../domain/chart-data'
import type { WeekSummary } from '../domain/types'

const WeightChart = lazy(() => import('./WeightChart'))

/** A line needs at least two points. */
const MIN_ENTRIES_FOR_CHART = 2

/** `weeks` newest first, as from `summarizeWeeks`. */
export function WeightChartPanel({ weeks }: { weeks: readonly WeekSummary[] }) {
  const [range, setRange] = useState<ChartRange>('4w')
  const shown = weeksInRange(weeks, range)
  const points = buildChartPoints(shown)
  const entriesShown = shown.reduce((total, week) => total + week.daysLogged, 0)

  return (
    <Panel title="Trend">
      <div className="mb-4">
        <Segmented label="Chart range" options={CHART_RANGES} value={range} onChange={setRange} />
      </div>
      {entriesShown < MIN_ENTRIES_FOR_CHART ? (
        <p className="m-0 border-3 border-dashed border-ink px-4 py-10 text-center text-sm font-semibold">
          Log at least two weigh-ins in this range to see a line.
        </p>
      ) : (
        <Suspense fallback={<div className="h-65" aria-hidden="true" />}>
          <WeightChart points={points} firstWeekStart={shown.at(-1)!.weekStart} />
        </Suspense>
      )}
      <p className="mt-3 mb-0 max-w-copy text-xs text-ink-soft">
        Small points are daily weigh-ins. The line joins weekly averages, drawn mid-week: it is the
        number to watch, because a single day moves with water and salt.
      </p>
    </Panel>
  )
}
