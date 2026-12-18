/**
 * Digits, optionally followed by one separator and more digits. Nothing else:
 * no sign, no exponent, no unit. A weight field that silently accepted
 * `1e2` or `79kg` would store something the user never meant.
 */
const WEIGHT_PATTERN = /^\d+(?:[.,]\d+)?$/

/**
 * Turn what the user typed into kilograms.
 *
 * Both `79.5` and `79,5` are accepted: Spanish keyboards and phones put a
 * comma on the decimal key. Returns `null` for anything that is not a plain
 * number; range and precision are checked by the schema, not here.
 */
export function parseWeightInput(raw: string): number | null {
  const trimmed = raw.trim()
  if (!WEIGHT_PATTERN.test(trimmed)) return null
  return Number(trimmed.replace(',', '.'))
}

/**
 * Decimals as typed, counted on the text. Counting on the number would be
 * wrong: floating point turns 79.7 into 79.70000000000000284 internally.
 */
export function countDecimals(raw: string): number {
  const [, decimals = ''] = raw.trim().split(/[.,]/)
  return decimals.length
}
