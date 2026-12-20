import type { RepResult, SetAnalysis } from './analysis'

/** Below this share of your best rep, the change is worth pointing at. */
export const NOTABLE_DROP = 0.9

/** More lean than the most upright rep by more than this is the body changing, not noise. */
export const NOTABLE_EXTRA_LEAN_DEGREES = 5

export function percent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`
}

export function degrees(value: number): string {
  return Number.isFinite(value) ? `${Math.round(value)}°` : '—'
}

export function seconds(value: number): string {
  return Number.isFinite(value) ? `${value.toFixed(1)}s` : '—'
}

/**
 * The shortest true thing to say about a repetition. Words describe what
 * changed against your own best rep; none of them is a grade.
 */
export function verdict(rep: RepResult, analysis: SetAnalysis): string {
  if (rep.index === analysis.deepestRep) return 'Deepest'

  const depthDrop = rep.depthRatio < NOTABLE_DROP
  const speedDrop = rep.speedRatio < NOTABLE_DROP

  if (depthDrop && speedDrop) return 'Shallower, slower'
  if (depthDrop) return 'Shallower'
  if (speedDrop) return 'Slower'
  return 'Held up'
}

/** True when this rep leaned clearly more than the most upright rep of the set. */
export function leanedMore(rep: RepResult, analysis: SetAnalysis): boolean {
  const leans = analysis.reps.map((r) => r.trunkLean).filter(Number.isFinite)
  if (leans.length === 0 || !Number.isFinite(rep.trunkLean)) return false
  return rep.trunkLean > Math.min(...leans) + NOTABLE_EXTRA_LEAN_DEGREES
}
