import { formatSignedWithUnit, formatWithUnit } from '../../../shared/numbers/format'

export function formatCm(value: number): string {
  return formatWithUnit(value, 'cm')
}

/** "+1.0 cm", "-2.5 cm", "0.0 cm". */
export function formatCmChange(value: number): string {
  return formatSignedWithUnit(value, 'cm')
}
