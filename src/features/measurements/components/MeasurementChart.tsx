import { differenceInCalendarDays } from 'date-fns'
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
import { parseIsoDate } from '../../../shared/dates/iso-date'
import { chartTheme } from '../../../styles/chart-theme'
import type { MeasuredValue } from '../domain/progress'

const CHART_HEIGHT_PX = 200
/** Space above and below the data, in cm. */
const Y_PADDING_CM = 1

type MeasurementChartProps = {
  /** Oldest first, at least two values. */
  series: readonly MeasuredValue[]
  label: string
}

/** One measurement over time. Loaded lazily with Recharts. */
export default function MeasurementChart({ series, label }: MeasurementChartProps) {
  const origin = parseIsoDate(series[0].date)
  const data = series.map((value) => ({
    day: differenceInCalendarDays(parseIsoDate(value.date), origin),
    date: value.date,
    valueCm: value.valueCm,
  }))
  const dateByDay = new Map(data.map((point) => [point.day, point.date]))
  const tick = {
    fill: chartTheme.inkSoft,
    fontFamily: chartTheme.font,
    fontSize: chartTheme.tickFontSize,
  }

  return (
    <div role="img" aria-label={`Chart of ${label} over time`}>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT_PX}>
        <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 16 }}>
          <CartesianGrid
            vertical={false}
            stroke={chartTheme.line}
            strokeWidth={chartTheme.gridStrokeWidth}
          />
          <XAxis
            dataKey="day"
            type="number"
            domain={['dataMin', 'dataMax']}
            ticks={data.map((point) => point.day)}
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            tickFormatter={(day: number) =>
              formatShortDate(dateByDay.get(day) ?? series[0].date).slice(4)
            }
          />
          <YAxis
            orientation="right"
            width={32}
            domain={[
              (min: number) => Math.floor(min - Y_PADDING_CM),
              (max: number) => Math.ceil(max + Y_PADDING_CM),
            ]}
            allowDecimals={false}
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
          />
          <Area
            dataKey="valueCm"
            type="linear"
            stroke="none"
            fill={chartTheme.accentSoft}
            fillOpacity={0.7}
            isAnimationActive={false}
          />
          <Line
            dataKey="valueCm"
            type="linear"
            stroke={chartTheme.accent}
            strokeWidth={chartTheme.lineStrokeWidth}
            strokeLinejoin="round"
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
