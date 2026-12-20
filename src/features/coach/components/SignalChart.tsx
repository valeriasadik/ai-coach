import { chartTheme } from '../../../styles/chart-theme'
import type { RepResult } from '../domain/analysis'
import { buildChart, CHART } from '../domain/chart'
import type { FrameSample } from '../domain/types'
import { Panel } from '../../../shared/ui/Panel'

type Props = {
  samples: FrameSample[]
  reps: RepResult[]
}

/**
 * The hip's height through the whole set: the signal everything else is read
 * from. The reps are the dips, depth is how far each falls, speed is how
 * steeply it climbs back. Showing it lets you check the table with your eyes.
 */
export function SignalChart({ samples, reps }: Props) {
  const shape = buildChart(samples, reps)
  if (!shape) return null

  const { width, height, padding } = CHART
  const baseline = height - padding.bottom

  return (
    <Panel title="Hip height through the set">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Hip height over time, with each rep marked at its lowest point"
        className="block h-auto w-full"
      >
        <path d={shape.area} fill={chartTheme.accentSoft} opacity={0.7} />
        <path
          d={shape.line}
          fill="none"
          stroke={chartTheme.accent}
          strokeWidth={chartTheme.lineStrokeWidth * 2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {shape.bottoms.map((bottom) => (
          <g key={bottom.index}>
            <line
              x1={bottom.x}
              y1={bottom.y}
              x2={bottom.x}
              y2={baseline}
              stroke={chartTheme.line}
              strokeWidth={2}
              strokeDasharray="6 6"
            />
            <circle
              cx={bottom.x}
              cy={bottom.y}
              r={9}
              fill={chartTheme.surface}
              stroke={chartTheme.accent}
              strokeWidth={chartTheme.pointStrokeWidth * 2}
            />
            <text
              x={bottom.x}
              y={height - 12}
              textAnchor="middle"
              fill={chartTheme.inkSoft}
              fontFamily={chartTheme.font}
              fontSize={34}
            >
              {bottom.index}
            </text>
          </g>
        ))}
      </svg>
      <p className="m-0 mt-3 text-caption text-ink-soft">
        Lower on the chart means lower in the frame. Each number is one rep at its deepest point,{' '}
        {shape.duration.toFixed(1)} seconds of video read {samples.length} times.
      </p>
    </Panel>
  )
}
