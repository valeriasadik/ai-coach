import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { formatShortDate } from '../../../shared/dates/format'
import type { IsoDate } from '../../../shared/dates/iso-date'
import { chartTheme } from '../../../styles/chart-theme'
import { dateForChartDay, type ChartPoint } from '../domain/chart-data'

const CHART_HEIGHT_PX = 200
/** Axis labels at round half kilos, so the scale reads at a glance. */
const Y_TICK_STEP_KG = 0.5

type WeightChartProps = {
  points: readonly ChartPoint[]
  firstWeekStart: IsoDate
}

/**
 * Daily weigh-ins as small pale points, weekly averages as the line: the
 * trend is the hero, a single day is not. Loaded lazily, because Recharts is
 * the largest dependency in the app.
 */
export default function WeightChart({ points, firstWeekStart }: WeightChartProps) {
  const yTicks = halfKiloTicks(points)
  const tick = {
    fill: chartTheme.inkSoft,
    fontFamily: chartTheme.font,
    fontSize: chartTheme.tickFontSize,
  }

  return (
    <div role="img" aria-label="Chart of daily weigh-ins and weekly averages">
      <ResponsiveContainer width="100%" height={CHART_HEIGHT_PX}>
        <ComposedChart data={[...points]} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
          <CartesianGrid
            vertical={false}
            stroke={chartTheme.line}
            strokeWidth={chartTheme.gridStrokeWidth}
          />
          <XAxis
            dataKey="day"
            type="number"
            domain={['dataMin', 'dataMax']}
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            tickFormatter={(day: number) =>
              formatShortDate(dateForChartDay(firstWeekStart, day)).slice(4)
            }
          />
          <YAxis
            orientation="right"
            width={32}
            domain={[yTicks[0], yTicks.at(-1)!]}
            ticks={yTicks}
            tick={tick}
            axisLine={false}
            tickLine={false}
          />
          <Area
            dataKey="weeklyAverageKg"
            type="linear"
            connectNulls
            stroke="none"
            fill={chartTheme.accentSoft}
            fillOpacity={0.7}
            isAnimationActive={false}
          />
          <Line
            dataKey="dailyKg"
            stroke="none"
            dot={{ r: chartTheme.dotRadius, fill: chartTheme.dot, stroke: 'none' }}
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="weeklyAverageKg"
            type="linear"
            connectNulls
            stroke={chartTheme.accent}
            strokeWidth={chartTheme.lineStrokeWidth}
            strokeLinejoin="round"
            strokeLinecap="round"
            dot={{
              r: chartTheme.pointRadius,
              fill: chartTheme.surface,
              stroke: chartTheme.accent,
              strokeWidth: chartTheme.pointStrokeWidth,
            }}
            activeDot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Ticks every half kilo, from just below the lowest value to just above the highest. */
function halfKiloTicks(points: readonly ChartPoint[]): number[] {
  const values = points
    .flatMap((point) => [point.dailyKg, point.weeklyAverageKg])
    .filter((v): v is number => v !== null)
  const low = Math.floor(Math.min(...values) / Y_TICK_STEP_KG) * Y_TICK_STEP_KG
  const high = Math.ceil(Math.max(...values) / Y_TICK_STEP_KG) * Y_TICK_STEP_KG
  const ticks: number[] = []
  for (let tick = low; tick <= high + 1e-9; tick += Y_TICK_STEP_KG)
    ticks.push(Number(tick.toFixed(1)))
  return ticks.length > 1 ? ticks : [low - Y_TICK_STEP_KG, high + Y_TICK_STEP_KG]
}
