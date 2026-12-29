import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { roundTicks } from '../../../shared/charts/round-ticks'
import { formatShortDate } from '../../../shared/dates/format'
import { chartTheme } from '../../../styles/chart-theme'
import type { Plot, PlottedPoint } from '../domain/evolution'
import { formatLoad } from '../domain/load'
import { formatWhen, type When } from '../domain/timeline'

const CHART_HEIGHT_PX = 220

type LoadChartProps = {
  plot: Plot
  /** What the chart shows, for people who cannot see it. The table below has every number. */
  label: string
}

type ChartRow = {
  position: number
  /** Two joined lines and one set of loose points, so nothing is joined across the break. */
  numbered: number | null
  dated: number | null
  elsewhere: number | null
  point: PlottedPoint
}

/** The load of each session. Loaded lazily with Recharts. */
export default function LoadChart({ plot, label }: LoadChartProps) {
  const rows = plot.points.map(toRow)
  const whenAt = new Map(plot.points.map((point) => [point.position, point.when]))
  // The axis does not start at zero: the question is how it changed, not how big it is.
  const yTicks = roundTicks(plot.points.map((point) => point.load.value))
  const tick = {
    fill: chartTheme.inkSoft,
    fontFamily: chartTheme.font,
    fontSize: chartTheme.tickFontSize,
  }

  return (
    <div role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT_PX}>
        <ComposedChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: 16 }}>
          <CartesianGrid
            vertical={false}
            stroke={chartTheme.line}
            strokeWidth={chartTheme.gridStrokeWidth}
          />
          <XAxis
            dataKey="position"
            type="number"
            domain={['dataMin', 'dataMax']}
            ticks={rows.map((row) => row.position)}
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            tickFormatter={(position: number) => tickLabel(whenAt.get(position))}
          />
          <YAxis
            orientation="right"
            width={32}
            domain={[yTicks[0], yTicks[yTicks.length - 1]]}
            ticks={yTicks}
            tick={tick}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: chartTheme.line }}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as ChartRow | undefined
              return active && row ? <SessionTooltip point={row.point} /> : null
            }}
          />
          {plot.breakAt !== null && (
            <ReferenceLine x={plot.breakAt} stroke={chartTheme.dot} strokeDasharray="4 4" />
          )}
          {(['numbered', 'dated'] as const).map((group) => (
            <Area
              key={`${group}-area`}
              dataKey={group}
              type="linear"
              connectNulls
              stroke="none"
              fill={chartTheme.accentSoft}
              fillOpacity={0.7}
              activeDot={false}
              isAnimationActive={false}
            />
          ))}
          {(['numbered', 'dated'] as const).map((group) => (
            <Line
              key={group}
              dataKey={group}
              type="linear"
              connectNulls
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
          ))}
          <Line
            dataKey="elsewhere"
            stroke="none"
            dot={{
              r: chartTheme.pointRadius,
              fill: chartTheme.surface,
              stroke: chartTheme.inkSoft,
              strokeWidth: chartTheme.loosePointStrokeWidth,
            }}
            activeDot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

function SessionTooltip({ point }: { point: PlottedPoint }) {
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-caption text-ink-soft tabular-nums">
      <p className="m-0 text-label font-semibold text-ink">{formatLoad(point.load)}</p>
      {point.reps.length > 0 && <p className="m-0">{point.reps.join(', ')} reps</p>}
      <p className="m-0 first-letter:uppercase">{formatWhen(point.when)}</p>
      {point.differentSetup && <p className="m-0">Different machine</p>}
    </div>
  )
}

function toRow(point: PlottedPoint): ChartRow {
  const { value } = point.load
  const isNumbered = 'number' in point.when
  return {
    position: point.position,
    numbered: !point.differentSetup && isNumbered ? value : null,
    dated: !point.differentSetup && !isNumbered ? value : null,
    elsewhere: point.differentSetup ? value : null,
    point,
  }
}

/** "3" for a numbered session, "2 Jan" for a dated one. */
function tickLabel(when: When | undefined): string {
  if (!when) return ''
  return 'number' in when ? String(when.number) : formatShortDate(when.date).slice(4)
}
