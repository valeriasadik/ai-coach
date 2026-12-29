import { z } from 'zod'
import { countDecimals } from '../../../shared/numbers/decimal-input'
import { unknownField } from '../../../shared/validation/unknown-field'

/**
 * How a load is counted. Plates are not converted to kg: what one weighs
 * depends on the machine.
 */
export const LOAD_UNITS = ['kg', 'lb', 'plates'] as const

export type LoadUnit = (typeof LOAD_UNITS)[number]

/** Zero is a real load: a set with body weight only. */
export const MIN_LOAD = 0
export const MAX_LOAD = 500
/** Micro plates weigh 0.25 kg, so two decimals. */
export const MAX_LOAD_DECIMALS = 2

export const loadNumberSchema = z
  .number()
  .min(MIN_LOAD, { error: `must be ${MIN_LOAD}–${MAX_LOAD}` })
  .max(MAX_LOAD, { error: `must be ${MIN_LOAD}–${MAX_LOAD}` })
  .refine((value) => countDecimals(String(value)) <= MAX_LOAD_DECIMALS, {
    error: `has more than ${MAX_LOAD_DECIMALS} decimals`,
  })

export const loadSchema = z.strictObject(
  {
    value: loadNumberSchema,
    unit: z.enum(LOAD_UNITS, { error: `must be one of: ${LOAD_UNITS.join(', ')}` }),
    /** The small add-on weight some plate machines have. */
    extraKg: loadNumberSchema.optional(),
  },
  { error: unknownField },
)

export type Load = z.infer<typeof loadSchema>

const upToTwoDecimals = new Intl.NumberFormat('en-GB', {
  maximumFractionDigits: MAX_LOAD_DECIMALS,
  useGrouping: false,
})

/** "60 kg", "36.25 kg", "1 plate", "3 plates + 2.3 kg". No padding zeros: it is what the machine says. */
export function formatLoad({ value, unit, extraKg }: Load): string {
  const name = unit === 'plates' && value === 1 ? 'plate' : unit
  const main = `${upToTwoDecimals.format(value)} ${name}`
  return extraKg ? `${main} + ${upToTwoDecimals.format(extraKg)} kg` : main
}
