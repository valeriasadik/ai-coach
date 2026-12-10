import type { RepResult, SetAnalysis } from '../lib/analysis'

/** Below this share of your best rep, the change is worth pointing at. */
const NOTABLE_DROP = 0.9

type Props = {
  analysis: SetAnalysis
}

function percent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`
}

function degrees(value: number): string {
  return Number.isFinite(value) ? `${Math.round(value)}°` : '—'
}

function seconds(value: number): string {
  return Number.isFinite(value) ? `${value.toFixed(1)}s` : '—'
}

/** The shortest true thing to say about a repetition. */
function verdict(rep: RepResult, analysis: SetAnalysis): string {
  if (rep.index === analysis.deepestRep) return 'deepest'

  const depthDrop = rep.depthRatio < NOTABLE_DROP
  const speedDrop = rep.speedRatio < NOTABLE_DROP

  if (depthDrop && speedDrop) return 'shallower and slower'
  if (depthDrop) return 'shallower'
  if (speedDrop) return 'slower'
  return 'held up'
}

export function RepTable({ analysis }: Props) {
  if (analysis.reps.length === 0) return null

  const leanest = Math.min(...analysis.reps.map((r) => r.trunkLean).filter(Number.isFinite))

  return (
    <section className="reps">
      <h2 className="reps-title">
        {analysis.reps.length} {analysis.reps.length === 1 ? 'rep' : 'reps'}, each against your
        best
      </h2>

      <table>
        <thead>
          <tr>
            <th>Rep</th>
            <th>Depth</th>
            <th>Speed</th>
            <th>Knee</th>
            {/* Secondary columns: the first to go when the screen is narrow. */}
            <th className="col-extra">Lean</th>
            <th className="col-extra">Down</th>
            <th className="col-extra">Up</th>
            <th className="col-verdict" />
          </tr>
        </thead>
        <tbody>
          {analysis.reps.map((rep) => (
            <tr key={rep.index} data-best={rep.index === analysis.deepestRep ? 'yes' : undefined}>
              <td className="num">{rep.index}</td>
              <td className="num" data-drop={rep.depthRatio < NOTABLE_DROP ? 'yes' : undefined}>
                {percent(rep.depthRatio)}
              </td>
              <td className="num" data-drop={rep.speedRatio < NOTABLE_DROP ? 'yes' : undefined}>
                {percent(rep.speedRatio)}
              </td>
              <td className="num">{degrees(rep.kneeAngle)}</td>
              <td
                className="num col-extra"
                // More lean than the most upright rep of the set, by enough to
                // be the body changing rather than the measurement wobbling.
                data-drop={
                  Number.isFinite(rep.trunkLean) && rep.trunkLean > leanest + 5 ? 'yes' : undefined
                }
              >
                {degrees(rep.trunkLean)}
              </td>
              <td className="num col-extra">{seconds(rep.descentSeconds)}</td>
              <td className="num col-extra">{seconds(rep.ascentSeconds)}</td>
              <td className="verdict col-verdict">{verdict(rep, analysis)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="reps-note">
        Depth and speed are shares of your own best rep in this set, so nothing here assumes what
        a correct squat looks like for your body. Knee and lean are degrees: a smaller knee angle
        is deeper, a larger lean is more folded forward. Down and up are how long each half of the
        rep took.
      </p>
    </section>
  )
}
