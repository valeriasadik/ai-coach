import { FocusStat } from '../../../shared/ui/FocusStat'
import { Panel } from '../../../shared/ui/Panel'
import { MEASUREMENT_INFO } from '../domain/catalog'
import { formatCm, formatCmChange } from '../domain/format'
import type { MeasurementProgress } from '../domain/progress'

/** One measurement's change since the first session: the top of the screen. */
export function FocusMeasurement({
  progress,
  sessions,
}: {
  progress: MeasurementProgress
  sessions: number
}) {
  const label = MEASUREMENT_INFO[progress.type].label
  if (!progress.latest) return null

  return (
    <Panel aria-label={`${label} progress`}>
      {progress.changeSinceStart === null ? (
        <FocusStat
          label={`${label} · latest`}
          value={formatCm(progress.latest.valueCm).replace(' cm', '')}
          unit="cm"
          detail={<span className="text-ink-soft">Measure again to see the change</span>}
        />
      ) : (
        <FocusStat
          label={`${label} · since start`}
          value={formatCmChange(progress.changeSinceStart).replace(' cm', '')}
          unit="cm"
          detail={
            <span className="text-ink-soft">
              Now {formatCm(progress.latest.valueCm)} · {sessions} sessions
            </span>
          }
        />
      )}
    </Panel>
  )
}
