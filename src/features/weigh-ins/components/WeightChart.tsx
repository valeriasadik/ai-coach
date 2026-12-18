import { Area, ComposedChart, Line, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { chartTheme } from '../../../styles/chart-theme'
import { dateForChartDay, type ChartPoint } from '../domain/chart-data'
import { formatShortDate } from '../../../shared/dates/format'
import type { IsoDate } from '../../../shared/dates/iso-date'

const CHART_HEIGHT_PX = 260
/** Space above and below the data, in kg, so points never sit on the frame. */
const Y_PADDING_KG = 0.5

type WeightChartProps = {
  points: readonly ChartPoint[]
  firstWeekStart: IsoDate
}

/**
 * Daily weigh-ins as small points, weekly averages as the line. Loaded lazily:
 * Recharts is the largest dependency in the app and only this screen uses it.
 */
export default function WeightChart({ points, firstWeekStart }: WeightChartProps) {
  const tick = {
    fill: chartTheme.ink,
    fontFamily: chartTheme.numberFont,
    fontSize: chartTheme.tickFontSize,
  }
  const axisLine = { stroke: chartTheme.ink, strokeWidth: chartTheme.axisStrokeWidth }

  return (
    <div role="img" aria-label="Chart of daily weigh-ins and weekly averages">
      <ResponsiveContainer width="100%" height={CHART_HEIGHT_PX}>
        <ComposedChart data={[...points]} margin={{ top: 8, right: 24, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="day"
            type="number"
            domain={['dataMin', 'dataMax']}
            tick={tick}
            axisLine={axisLine}
            tickLine={axisLine}
            tickFormatter={(day: number) =>
              formatShortDate(dateForChartDay(firstWeekStart, day)).slice(4)
            }
          />
          <YAxis
            width={48}
            domain={[
              (min: number) => Math.floor(min - Y_PADDING_KG),
              (max: number) => Math.ceil(max + Y_PADDING_KG),
            ]}
            tick={tick}
            axisLine={axisLine}
            tickLine={axisLine}
            allowDecimals={false}
          />
          <Area
            dataKey="weeklyAverageKg"
            type="linear"
            connectNulls
            stroke="none"
            fill={chartTheme.yellow}
            fillOpacity={1}
            isAnimationActive={false}
          />
          <Line
            dataKey="weeklyAverageKg"
            type="linear"
            connectNulls
            stroke={chartTheme.ink}
            strokeWidth={chartTheme.lineStrokeWidth}
            strokeLinejoin="round"
            strokeLinecap="round"
            dot={{
              r: 6,
              fill: chartTheme.blue,
              stroke: chartTheme.ink,
              strokeWidth: chartTheme.pointStrokeWidth,
            }}
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="dailyKg"
            stroke="none"
            dot={{
              r: 3.5,
              fill: chartTheme.paper,
              stroke: chartTheme.ink,
              strokeWidth: chartTheme.dailyPointStrokeWidth,
            }}
            activeDot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
