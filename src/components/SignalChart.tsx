import { buildChart, CHART } from '../lib/chart'
import type { RepResult } from '../lib/analysis'
import type { FrameSample } from '../types'

type Props = {
  samples: FrameSample[]
  reps: RepResult[]
}

/**
 * The hip's height through the whole set.
 *
 * This is the signal everything else is read from: the repetitions are the
 * dips, the depth is how far each one falls, the speed is how steeply it
 * climbs back. Showing it turns the table from a set of assertions into
 * something you can check with your eyes.
 */
export function SignalChart({ samples, reps }: Props) {
  const shape = buildChart(samples, reps)
  if (!shape) return null

  const { width, height, padding } = CHART
  const baseline = height - padding.bottom

  return (
    <figure className="chart">
      <figcaption className="chart-title">Hip height through the set</figcaption>

      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Hip height over time">
        <path className="chart-area" d={shape.area} />
        <path className="chart-line" d={shape.line} />

        {shape.bottoms.map((bottom) => (
          <g key={bottom.index}>
            <line
              className="chart-drop"
              x1={bottom.x}
              y1={bottom.y}
              x2={bottom.x}
              y2={baseline}
            />
            <circle className="chart-dot" cx={bottom.x} cy={bottom.y} r={9} />
            <text className="chart-rep" x={bottom.x} y={height - 12} textAnchor="middle">
              {bottom.index}
            </text>
          </g>
        ))}

        <line className="chart-axis" x1={padding.left} y1={baseline} x2={width - padding.right} y2={baseline} />
      </svg>

      <p className="chart-note">
        Lower on the chart means lower in the frame. Each numbered mark is one rep at its
        deepest point &mdash; {shape.duration.toFixed(1)} seconds of video, read{' '}
        {samples.length} times.
      </p>
    </figure>
  )
}
