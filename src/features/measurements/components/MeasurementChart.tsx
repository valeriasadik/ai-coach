import { differenceInCalendarDays } from 'date-fns'
import { Area, ComposedChart, Line, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { formatShortDate } from '../../../shared/dates/format'
import { parseIsoDate } from '../../../shared/dates/iso-date'
import { chartTheme } from '../../../styles/chart-theme'
import type { MeasuredValue } from '../domain/progress'

const CHART_HEIGHT_PX = 240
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
    fill: chartTheme.ink,
    fontFamily: chartTheme.numberFont,
    fontSize: chartTheme.tickFontSize,
  }
  const axisLine = { stroke: chartTheme.ink, strokeWidth: chartTheme.axisStrokeWidth }

  return (
    <div role="img" aria-label={`Chart of ${label} over time`}>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT_PX}>
        <ComposedChart data={data} margin={{ top: 8, right: 24, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="day"
            type="number"
            domain={['dataMin', 'dataMax']}
            ticks={data.map((point) => point.day)}
            tick={tick}
            axisLine={axisLine}
            tickLine={axisLine}
            tickFormatter={(day: number) =>
              formatShortDate(dateByDay.get(day) ?? series[0].date).slice(4)
            }
          />
          <YAxis
            width={48}
            domain={[
              (min: number) => Math.floor(min - Y_PADDING_CM),
              (max: number) => Math.ceil(max + Y_PADDING_CM),
            ]}
            allowDecimals={false}
            tick={tick}
            axisLine={axisLine}
            tickLine={axisLine}
          />
          <Area
            dataKey="valueCm"
            type="linear"
            stroke="none"
            fill={chartTheme.yellow}
            fillOpacity={1}
            isAnimationActive={false}
          />
          <Line
            dataKey="valueCm"
            type="linear"
            stroke={chartTheme.ink}
            strokeWidth={chartTheme.lineStrokeWidth}
            strokeLinejoin="round"
            dot={{
              r: 6,
              fill: chartTheme.blue,
              stroke: chartTheme.ink,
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
