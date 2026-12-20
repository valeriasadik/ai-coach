import { lazy, Suspense, useState } from 'react'
import { Panel } from '../../../shared/ui/Panel'
import { Select } from '../../../shared/ui/Select'
import { MEASUREMENT_INFO } from '../domain/catalog'
import { seriesFor } from '../domain/progress'
import { MEASUREMENT_TYPES, type MeasurementSession, type MeasurementType } from '../domain/types'

const MeasurementChart = lazy(() => import('./MeasurementChart'))

/** A line needs at least two points. */
const MIN_VALUES_FOR_CHART = 2

const OPTIONS = MEASUREMENT_TYPES.map((type) => ({
  value: type,
  label: MEASUREMENT_INFO[type].label,
}))

type MeasurementTrendPanelProps = {
  sessions: readonly MeasurementSession[]
  type: MeasurementType
  onTypeChange: (type: MeasurementType) => void
}

export function MeasurementTrendPanel({
  sessions,
  type,
  onTypeChange,
}: MeasurementTrendPanelProps) {
  const series = seriesFor(sessions, type)
  const label = MEASUREMENT_INFO[type].label

  return (
    <Panel title="Trend">
      <Select
        label="Measurement"
        options={OPTIONS}
        value={type}
        onChange={onTypeChange}
        className="mb-4"
      />
      {series.length < MIN_VALUES_FOR_CHART ? (
        <p className="m-0 px-4 py-8 text-center text-sm text-ink-soft">
          {label} needs at least two sessions to draw a line.
        </p>
      ) : (
        <Suspense fallback={<div className="h-50" aria-hidden="true" />}>
          <MeasurementChart series={series} label={label} />
        </Suspense>
      )}
    </Panel>
  )
}

/** Keeps the selected type when the panel is used on its own, as in tests. */
export function MeasurementTrendPanelWithState({
  sessions,
}: {
  sessions: readonly MeasurementSession[]
}) {
  const [type, setType] = useState<MeasurementType>('waistHigh')
  return <MeasurementTrendPanel sessions={sessions} type={type} onTypeChange={setType} />
}
