import type { IsoDate } from '../../../shared/dates/iso-date'
import { MEASUREMENT_TYPES, type MeasurementSession, type MeasurementType } from './types'

export type MeasuredValue = { date: IsoDate; valueCm: number }

export type MeasurementProgress = {
  type: MeasurementType
  latest: MeasuredValue | null
  /** Latest minus the previous value of this type; null with fewer than two values. */
  changeSincePrevious: number | null
  /** Latest minus the first value of this type; null with fewer than two values. */
  changeSinceStart: number | null
}

/** Every value of one type, oldest first, skipping sessions where it was not measured. */
export function seriesFor(
  sessions: readonly MeasurementSession[],
  type: MeasurementType,
): MeasuredValue[] {
  return [...sessions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((session) => {
      const valueCm = session.values[type]
      return valueCm === undefined ? [] : [{ date: session.date, valueCm }]
    })
}

/** One row per type, in the catalogue order. */
export function summarizeProgress(sessions: readonly MeasurementSession[]): MeasurementProgress[] {
  return MEASUREMENT_TYPES.map((type) => {
    const series = seriesFor(sessions, type)
    const latest = series.at(-1) ?? null
    const previous = series.at(-2)
    const first = series[0]

    return {
      type,
      latest,
      changeSincePrevious: latest && previous ? difference(latest.valueCm, previous.valueCm) : null,
      changeSinceStart:
        latest && series.length > 1 ? difference(latest.valueCm, first.valueCm) : null,
    }
  })
}

/** Values have one decimal at most: subtract in whole tenths so 30.3 - 30.1 is 0.2, not 0.19999. */
function difference(later: number, earlier: number): number {
  return (Math.round(later * 10) - Math.round(earlier * 10)) / 10
}
