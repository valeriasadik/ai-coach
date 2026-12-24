import { clsx } from 'clsx'
import type { RepResult } from '../domain/analysis'
import type { CheckStatus, RepChecks } from '../domain/checks'
import { seconds } from '../domain/rep-summary'
import { Panel } from '../../../shared/ui/Panel'

const WORDS: Record<CheckStatus, string> = {
  met: 'Met',
  borderline: 'Borderline',
  'not-met': 'Not met',
  'not-measured': 'Not measured',
}

type Props = {
  reps: readonly RepChecks[]
  results: readonly RepResult[]
}

/** The count of a rep, and under it what was left out of that count. */
function summary({ checks, met, judged, borderline }: RepChecks): {
  headline: string
  rest: string
} {
  const unmeasured = checks.length - judged - borderline
  if (unmeasured === checks.length) return { headline: 'Not measured', rest: '' }

  const parts = [
    judged > 0 && `${met} of ${judged} met`,
    borderline > 0 && `${borderline} borderline`,
    unmeasured > 0 && `${unmeasured} not measured`,
  ].filter((part) => part !== false)
  return { headline: parts[0], rest: parts.slice(1).join(' · ') }
}

/**
 * What a trainer checks, rep by rep. The count is of clear answers only:
 * "1 of 1 met, 2 not measured" is honest where "1 of 3" would not be.
 */
export function RepChecksPanel({ reps, results }: Props) {
  if (reps.length === 0) return null

  return (
    <Panel title="Checks per rep">
      <ul className="m-0 flex list-none flex-col p-0">
        {reps.map((rep) => {
          const result = results.find((r) => r.index === rep.rep)
          const { headline, rest } = summary(rep)
          return (
            <li key={rep.rep} className="border-t border-line first:border-t-0">
              <details className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-control focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block font-semibold">Rep {rep.rep}</span>
                    {result && (
                      <span className="block text-caption text-ink-soft tabular-nums">
                        Down {seconds(result.descentSeconds)} · Bottom{' '}
                        {seconds(result.pauseSeconds)} · Up {seconds(result.ascentSeconds)}
                      </span>
                    )}
                  </span>
                  <span className="text-right text-label tabular-nums">
                    <span className="block font-medium">{headline}</span>
                    {rest && <span className="block text-caption text-ink-soft">{rest}</span>}
                  </span>
                </summary>
                <ul className="m-0 mt-3 flex list-none flex-col gap-2.5 p-0">
                  {rep.checks.map((check) => (
                    <li key={check.id} className="flex items-baseline justify-between gap-3">
                      <span className="text-label">
                        <span className="block font-medium">{check.label}</span>
                        <span className="block text-caption text-ink-soft">
                          {check.value ? `${check.value} · ` : ''}target {check.target}
                        </span>
                      </span>
                      <span
                        className={clsx(
                          'shrink-0 text-caption',
                          check.status === 'not-met' ? 'font-semibold' : 'text-ink-soft',
                        )}
                      >
                        {WORDS[check.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
