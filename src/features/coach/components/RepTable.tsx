import { clsx } from 'clsx'
import type { SetAnalysis } from '../domain/analysis'
import { degrees, leanedMore, percent, seconds, verdict } from '../domain/rep-summary'
import { Meter } from '../../../shared/ui/Meter'
import { Panel } from '../../../shared/ui/Panel'

/**
 * Every rep against the best rep of the same set. Bars show depth and rise
 * speed; the last column says in words what changed. Lean and timing are
 * secondary and appear from 640px.
 */
export function RepTable({ analysis }: { analysis: SetAnalysis }) {
  if (analysis.reps.length === 0) return null
  const count = analysis.reps.length

  return (
    <Panel title={`${count} ${count === 1 ? 'rep' : 'reps'}, each against your best`}>
      <table className="w-full border-collapse text-left text-label tabular-nums">
        <caption className="sr-only">Depth, speed, knee angle and timing for each rep</caption>
        <thead>
          <tr className="text-caption text-ink-soft">
            <th scope="col" className="pr-3 pb-2 font-medium">
              Rep
            </th>
            <th scope="col" className="pr-3 pb-2 font-medium">
              Depth
            </th>
            <th scope="col" className="pr-3 pb-2 font-medium">
              Speed
            </th>
            <th scope="col" className="hidden pr-3 pb-2 font-medium sm:table-cell">
              Knee
            </th>
            <th scope="col" className="hidden pr-3 pb-2 font-medium sm:table-cell">
              Lean
            </th>
            <th scope="col" className="hidden pr-3 pb-2 font-medium sm:table-cell">
              Down
            </th>
            <th scope="col" className="hidden pr-3 pb-2 font-medium sm:table-cell">
              Up
            </th>
            <th scope="col" className="pb-2 text-right font-medium">
              <span className="sr-only">What changed</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {analysis.reps.map((rep) => {
            const said = verdict(rep, analysis)
            return (
              <tr key={rep.index} className="border-t border-line">
                <th scope="row" className="py-2.5 pr-3 text-left font-semibold">
                  {rep.index}
                </th>
                <td className="w-1/4 py-2.5 pr-3">
                  <span className="mb-1 block text-ink-soft">{percent(rep.depthRatio)}</span>
                  <Meter label={`Rep ${rep.index} depth`} value={rep.depthRatio} />
                </td>
                <td className="w-1/4 py-2.5 pr-3">
                  <span className="mb-1 block text-ink-soft">{percent(rep.speedRatio)}</span>
                  <Meter label={`Rep ${rep.index} rise speed`} value={rep.speedRatio} />
                </td>
                <td className="hidden py-2.5 pr-3 sm:table-cell">{degrees(rep.kneeAngle)}</td>
                <td
                  className={clsx(
                    'hidden py-2.5 pr-3 sm:table-cell',
                    leanedMore(rep, analysis) && 'font-semibold',
                  )}
                >
                  {degrees(rep.trunkLean)}
                </td>
                <td className="hidden py-2.5 pr-3 sm:table-cell">{seconds(rep.descentSeconds)}</td>
                <td className="hidden py-2.5 pr-3 sm:table-cell">{seconds(rep.ascentSeconds)}</td>
                <td
                  className={clsx(
                    'py-2.5 text-right',
                    said === 'Held up' ? 'text-ink-soft' : 'font-medium',
                  )}
                >
                  {said}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="m-0 mt-4 text-caption text-ink-soft">
        Depth and speed are shares of your own best rep in this set, so nothing here assumes what a
        correct squat looks like for your body. A smaller knee angle is deeper; more lean is more
        folded forward.
      </p>
    </Panel>
  )
}
