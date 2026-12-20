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
    <div className="flex flex-col gap-3">
      <Segmented label="Chart range" options={CHART_RANGES} value={range} onChange={setRange} />
      <Panel tight aria-label="Trend">
        {entriesShown < MIN_ENTRIES_FOR_CHART ? (
          <p className="m-0 px-4 py-10 text-center text-sm text-ink-soft">
            Log at least two weigh-ins in this range to see a line.
          </p>
        ) : (
          <Suspense fallback={<div className="h-50" aria-hidden="true" />}>
            <WeightChart points={points} firstWeekStart={shown.at(-1)!.weekStart} />
          </Suspense>
        )}
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 px-1 text-caption text-ink-soft">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 rounded-full bg-dot" />
            Daily weigh-in
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.75 w-4 rounded-full bg-accent" />
            Weekly average
          </span>
        </div>
      </Panel>
    </div>
  )
}
