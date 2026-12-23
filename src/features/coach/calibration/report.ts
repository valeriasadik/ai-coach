import type { CheckStatus } from '../domain/checks'
import type { SetReview } from '../domain/review'
import type { TruthFile } from './clip-file'
import { CHECK_IDS, compare, disagree, JUDGED, pairReps } from './compare'

const COACH_WORDS: Record<CheckStatus, string> = {
  met: 'ok',
  borderline: 'borderline',
  'not-met': 'fault',
  'not-measured': 'not measured',
}

const COLUMNS = ['rep', 'check', 'number', 'shown', 'coach', 'trainer', ''] as const
type Row = readonly string[]

/** One clip as text: every judged check, its measure and both verdicts. */
export function reportClip(review: SetReview, truth: TruthFile): string {
  const { pairs, extra } = pairReps(review, truth)

  const rows = pairs.flatMap(({ judged, found }): Row[] => {
    const at = `${judged.bottomT.toFixed(1)} s`
    if (!found) return [[at, '', '', '', 'not found', '', '≠']]
    return JUDGED.map((what) => {
      const check = found.checks.find((candidate) => candidate.id === CHECK_IDS[what])
      const coach = check ? COACH_WORDS[check.status] : 'no check yet'
      return [
        at,
        what,
        check?.raw?.toFixed(3) ?? '',
        check?.value ?? '',
        coach,
        judged[what],
        disagree(check?.status, judged[what]) ? '≠' : '',
      ]
    })
  })
  const madeUp = extra.map((rep): Row => [
    `${rep.bottomT.toFixed(1)} s`,
    '',
    '',
    '',
    'extra',
    '',
    '≠',
  ])

  const disagreements = compare(review, truth).length
  return [
    `${truth.clip} — ${disagreements} disagreements, judged by ${truth.judgedBy}${truth.confirmed ? '' : ' (not confirmed)'}`,
    ...align([COLUMNS, ...rows, ...madeUp]),
    `trainer's fix: ${truth.fix} · coach: ${review.fix?.text ?? 'nothing'}`,
  ].join('\n')
}

function align(rows: readonly Row[]): string[] {
  const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)))
  return rows.map((row) =>
    row
      .map((cell, column) => cell.padEnd(widths[column]))
      .join('  ')
      .trimEnd(),
  )
}
