/** English UI, full stop as decimal separator, always one decimal. */
const oneDecimal = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const signedOneDecimal = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
})

/** "79.4 kg" */
export function formatWithUnit(value: number, unit: string): string {
  return `${oneDecimal.format(value)} ${unit}`
}

/**
 * "+0.3 kg", "-0.6 kg". A value that rounds to 0.0 gets no sign, so the
 * screen never shows "-0.0". The minus is a plain hyphen so the text can be
 * searched and copied.
 */
export function formatSignedWithUnit(value: number, unit: string): string {
  return `${signedOneDecimal.format(value).replace('\u2212', '-')} ${unit}`
}
