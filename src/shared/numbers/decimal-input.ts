/**
 * Digits, optionally followed by one separator and more digits. Nothing else:
 * no sign, no exponent, no unit. A field that silently accepted `1e2` or
 * `79kg` would store something the user never meant.
 */
const DECIMAL_PATTERN = /^\d+(?:[.,]\d+)?$/

/**
 * Turn what the user typed into a number.
 *
 * Both `79.5` and `79,5` are accepted: Spanish keyboards and phones put a
 * comma on the decimal key. Returns `null` for anything that is not a plain
 * positive number; range and precision are checked by each feature's schema.
 */
export function parseDecimalInput(raw: string): number | null {
  const trimmed = raw.trim()
  if (!DECIMAL_PATTERN.test(trimmed)) return null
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
