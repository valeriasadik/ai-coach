import { lazy, Suspense, useState } from 'react'
import { Panel } from '../../../shared/ui/Panel'
import { Select } from '../../../shared/ui/Select'
import { MEASUREMENT_INFO } from '../domain/catalog'
import { seriesFor } from '../domain/progress'
import { MEASUREMENT_TYPES, type MeasurementSession, type MeasurementType } from '../domain/types'

const MeasurementChart = lazy(() => import('./MeasurementChart'))

const DEFAULT_TYPE: MeasurementType = 'waistHigh'
/** A line needs at least two points. */
const MIN_VALUES_FOR_CHART = 2

const OPTIONS = MEASUREMENT_TYPES.map((type) => ({
  value: type,
  label: MEASUREMENT_INFO[type].label,
}))

export function MeasurementTrendPanel({ sessions }: { sessions: readonly MeasurementSession[] }) {
  const [type, setType] = useState<MeasurementType>(DEFAULT_TYPE)
  const series = seriesFor(sessions, type)
  const label = MEASUREMENT_INFO[type].label

  return (
    <Panel title="Trend">
      <Select
        label="Measurement"
        options={OPTIONS}
        value={type}
        onChange={setType}
        className="mb-4 sm:max-w-1/2"
      />
      {series.length < MIN_VALUES_FOR_CHART ? (
        <p className="m-0 border-3 border-dashed border-ink px-4 py-10 text-center text-sm font-semibold">
          {label} needs at least two sessions to draw a line.
        </p>
      ) : (
        <Suspense fallback={<div className="h-60" aria-hidden="true" />}>
          <MeasurementChart series={series} label={label} />
        </Suspense>
      )}
    </Panel>
  )
}
