import type { LoadMeaning } from './exercises'
import { formatLoad, type Load, type LoadUnit } from './load'
import { formatWhen, lastUsual, type SessionPoint } from './timeline'

/** The units an exercise was logged in, the one in use now first. */
export function unitsOf(timeline: readonly SessionPoint[]): LoadUnit[] {
  const newestFirst = [...timeline].reverse()
  const inUse = lastUsual(timeline)
  return [...new Set([...(inUse ? [inUse] : []), ...newestFirst].map((point) => point.load.unit))]
}

/** The sessions that can be compared: one unit, on the usual machine. */
export function comparable(timeline: readonly SessionPoint[], unit: LoadUnit): SessionPoint[] {
  return timeline.filter((point) => point.load.unit === unit && !point.differentSetup)
}

export type PlottedPoint = SessionPoint & {
  /** Place on the horizontal axis, counted over every session, whatever its unit. */
  position: number
}

export type Plot = {
  points: PlottedPoint[]
  /** Where the sessions without a date end and the dated ones start, if both are shown. */
  breakAt: number | null
}

/**
 * Where each session of one unit goes on the chart. Dated sessions start one
 * place later: nobody knows how much time went by between the two groups.
 */
export function plotOf(timeline: readonly SessionPoint[], unit: LoadUnit): Plot {
  const numbered = timeline.filter((point) => 'number' in point.when).length
  const points = timeline
    .map((point, index) => ({ ...point, position: index < numbered ? index : index + 1 }))
    .filter((point) => point.load.unit === unit)
  const hasBoth =
    points.some((point) => 'number' in point.when) && points.some((point) => 'date' in point.when)
  return { points, breakAt: hasBoth ? numbered : null }
}

export type Change = {
  /** "+14 kg since session 1", "10 kg less assistance since session 1". */
  load: string
  /** Only when the load is the same and the reps are not. */
  reps: string | null
}

/**
 * From the first comparable session to the last one. A fact with its
 * direction, never a verdict. `null` when there is nothing to compare.
 */
export function describeChange(
  points: readonly SessionPoint[],
  loadMeaning: LoadMeaning,
): Change | null {
  if (points.length < 2) return null
  const first = points[0]
  const last = points[points.length - 1]
  const since = formatWhen(first.when)
  const differences = loadDifferences(first.load, last.load)

  if (differences.length === 0) {
    return { load: `Same load as in ${since}`, reps: describeReps(first.reps, last.reps) }
  }
  const change =
    loadMeaning === 'assistance'
      ? `${differences.map(asAssistance).join(', ')} assistance`
      : differences.map(asSigned).join(', ')
  return { load: `${change} since ${since}`, reps: null }
}

/** Under this, two loads are the same and the rest is floating point noise. */
const SMALLEST_DIFFERENCE = 0.005

/** Plates and the add-on weight are compared apart, because plates have no known kg. */
function loadDifferences(first: Load, last: Load): Load[] {
  const differences: Load[] = [
    { value: last.value - first.value, unit: last.unit },
    { value: (last.extraKg ?? 0) - (first.extraKg ?? 0), unit: 'kg' },
  ]
  return differences.filter(({ value }) => Math.abs(value) >= SMALLEST_DIFFERENCE)
}

function asSigned({ value, unit }: Load): string {
  return `${value > 0 ? '+' : '-'}${formatLoad({ value: Math.abs(value), unit })}`
}

function asAssistance({ value, unit }: Load): string {
  return `${formatLoad({ value: Math.abs(value), unit })} ${value > 0 ? 'more' : 'less'}`
}

function describeReps(first: readonly number[], last: readonly number[]): string | null {
  if (first.length === 0 || last.length === 0) return null
  const [then, now] = [first.join(', '), last.join(', ')]
  return then === now ? null : `Reps then: ${then}. Now: ${now}.`
}
