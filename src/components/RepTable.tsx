import type { RepResult, SetAnalysis } from '../lib/analysis'

/** Below this share of your best rep, the change is worth pointing at. */
const NOTABLE_DROP = 0.9

type Props = {
  analysis: SetAnalysis
}

function percent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`
}

/** The shortest true thing to say about a repetition. */
function verdict(rep: RepResult, analysis: SetAnalysis): string {
  if (rep.index === analysis.deepestRep) return 'deepest'
  if (rep.index === analysis.fastestRep) return 'fastest'

  const depthDrop = rep.depthRatio < NOTABLE_DROP
  const speedDrop = rep.speedRatio < NOTABLE_DROP

  if (depthDrop && speedDrop) return 'shallower and slower'
  if (depthDrop) return 'shallower'
  if (speedDrop) return 'slower'
  return 'held up'
}

export function RepTable({ analysis }: Props) {
  if (analysis.reps.length === 0) return null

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
            <th />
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
              <td className="num">{rep.kneeAngle.toFixed(0)}&deg;</td>
              <td className="verdict">{verdict(rep, analysis)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="reps-note">
        Every number is measured against your own best rep in this set, so nothing here assumes
        what a correct squat looks like for your body.
      </p>
    </section>
  )
}
