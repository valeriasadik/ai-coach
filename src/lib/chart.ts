import { smooth } from './signal'
import type { FrameSample } from '../types'

/** The drawing area, in SVG user units. CSS scales it to whatever fits. */
export const CHART = {
  width: 1000,
  height: 280,
  padding: { top: 18, right: 18, bottom: 40, left: 18 },
} as const

export type ChartShape = {
  /** The trace itself. */
  line: string
  /** The same trace closed along the bottom, for the fill. */
  area: string
  /** Where each repetition bottomed out, in SVG x. */
  bottoms: { index: number; x: number; y: number }[]
  /** Length of the clip in seconds, for the axis. */
  duration: number
}

type RepBottom = { index: number; bottomT: number }

/**
 * Turn the hip trace into SVG paths.
 *
 * The y axis is NOT inverted. Image coordinates already grow downwards, so
 * plotting hipY straight down the page means a deeper squat draws a deeper
 * dip - the chart reads the way the movement feels, with no mental flip.
 *
 * Kept apart from the component so the geometry can be tested without
 * rendering anything.
 */
export function buildChart(samples: FrameSample[], reps: RepBottom[]): ChartShape | null {
  if (samples.length < 2) return null

  const { width, height, padding } = CHART
  const innerWidth = width - padding.left - padding.right
  const innerHeight = height - padding.top - padding.bottom

  const times = samples.map((s) => s.t)
  const hip = smooth(
    samples.map((s) => s.hipY),
    5,
  )

  const duration = times[times.length - 1] - times[0]
  if (duration <= 0) return null

  const lowest = Math.min(...hip)
  const highest = Math.max(...hip)
  const span = highest - lowest

  // A set with no movement would divide by zero and draw a flat line through
  // the middle, which is the honest picture anyway.
  const toY = (value: number) =>
    span === 0
      ? padding.top + innerHeight / 2
      : padding.top + ((value - lowest) / span) * innerHeight

  const toX = (t: number) => padding.left + ((t - times[0]) / duration) * innerWidth

  const points = hip.map((value, i) => `${toX(times[i]).toFixed(1)},${toY(value).toFixed(1)}`)

  const line = `M ${points.join(' L ')}`
  const area = `${line} L ${toX(times[times.length - 1]).toFixed(1)},${(
    padding.top + innerHeight
  ).toFixed(1)} L ${toX(times[0]).toFixed(1)},${(padding.top + innerHeight).toFixed(1)} Z`

  const bottoms = reps.map((rep) => {
    // The sample nearest the recorded bottom, so the marker sits on the trace
    // rather than near it.
    let nearest = 0
    for (let i = 1; i < times.length; i++) {
      if (Math.abs(times[i] - rep.bottomT) < Math.abs(times[nearest] - rep.bottomT)) nearest = i
    }

    return { index: rep.index, x: toX(times[nearest]), y: toY(hip[nearest]) }
  })

  return { line, area, bottoms, duration }
}
