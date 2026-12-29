/** Steps people count in, repeated for every power of ten. */
const ROUND_STEPS = [1, 2, 5, 10]
const MAX_INTERVALS = 5

/**
 * Evenly spaced round numbers that leave the lowest and the highest value
 * inside, never on the edge. Never below zero, for things that are weighed.
 */
export function roundTicks(values: readonly number[]): number[] {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const step = roundStep((max - min) / (MAX_INTERVALS - 1))
  const low = Math.max(0, (Math.ceil(min / step) - 1) * step)
  const high = (Math.floor(max / step) + 1) * step
  const intervals = Math.round((high - low) / step)
  return Array.from({ length: intervals + 1 }, (_, index) => low + index * step)
}

/** The smallest round step that is at least `atLeast`, and at least 1. */
function roundStep(atLeast: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(atLeast, 1)))
  const step = ROUND_STEPS.find((candidate) => candidate * power >= atLeast) ?? 10
  return step * power
}
