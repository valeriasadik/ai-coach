import { z } from 'zod'
import { isIsoDate, type IsoDate } from '../../../shared/dates/iso-date'
import { countDecimals, parseDecimalInput } from '../../../shared/numbers/decimal-input'
import { MAX_CM, MAX_CM_DECIMALS, MAX_JUMP_CM, MIN_CM } from './constants'
import {
  MEASUREMENT_TYPES,
  type MeasurementSession,
  type MeasurementType,
  type MeasurementValues,
} from './types'

const RANGE_MESSAGE = `Enter a value between ${MIN_CM} and ${MAX_CM} cm.`
export const EMPTY_SESSION_MESSAGE = 'Fill in at least one measurement.'

/** An empty field means "not measured"; anything else must be a valid number of cm. */
const optionalCentimetres = z
  .string()
  .trim()
  .refine((value) => value === '' || parseDecimalInput(value) !== null, {
    error: 'Enter a number, for example 80.5.',
    abort: true,
  })
  .refine((value) => value === '' || countDecimals(value) <= MAX_CM_DECIMALS, {
    error: `Use at most ${MAX_CM_DECIMALS} decimal.`,
    abort: true,
  })
  .transform((value) => (value === '' ? undefined : (parseDecimalInput(value) as number)))
  .pipe(
    z
      .number()
      .min(MIN_CM, { error: RANGE_MESSAGE })
      .max(MAX_CM, { error: RANGE_MESSAGE })
      .optional(),
  )

const valuesShape = Object.fromEntries(
  MEASUREMENT_TYPES.map((type) => [type, optionalCentimetres]),
) as Record<MeasurementType, typeof optionalCentimetres>

export type MeasurementFormInput = {
  date: string
  values: Record<MeasurementType, string>
}

/** Schema for the measurement form: raw text in, a `MeasurementSession` out. */
export function createMeasurementSchema(today: IsoDate) {
  return z
    .object({
      date: z
        .string()
        .refine(isIsoDate, { error: 'Enter a valid date.' })
        .refine((value) => value <= today, { error: 'The date cannot be in the future.' }),
      values: z.object(valuesShape),
    })
    .transform(({ date, values }): MeasurementSession => ({ date, values: withoutEmpty(values) }))
    .refine((session) => Object.keys(session.values).length > 0, {
      error: EMPTY_SESSION_MESSAGE,
      path: ['values'],
    })
}

function withoutEmpty(values: MeasurementValues): MeasurementValues {
  const filled: MeasurementValues = {}
  for (const type of MEASUREMENT_TYPES) {
    const value = values[type]
    if (value !== undefined) filled[type] = value
  }
  return filled
}

export function emptyFormValues(): Record<MeasurementType, string> {
  return Object.fromEntries(MEASUREMENT_TYPES.map((type) => [type, ''])) as Record<
    MeasurementType,
    string
  >
}

export type MeasurementJump = {
  type: MeasurementType
  previous: { date: IsoDate; valueCm: number }
  /** Candidate minus previous, in cm. */
  differenceCm: number
}

/** Values have at most one decimal, so whole tenths compare exactly. */
const TENTHS_PER_CM = 10

function toTenths(cm: number): number {
  return Math.round(cm * TENTHS_PER_CM)
}

/**
 * Values that differ from the previous value of the same measurement by more
 * than `MAX_JUMP_CM`. "Previous" is the latest session dated before the
 * candidate that has that measurement. The session being edited
 * (`ignoreDate`) and the one about to be replaced are skipped.
 */
export function findJumps(
  sessions: readonly MeasurementSession[],
  candidate: MeasurementSession,
  options: { ignoreDate?: IsoDate } = {},
): MeasurementJump[] {
  const earlier = sessions
    .filter((session) => session.date < candidate.date && session.date !== options.ignoreDate)
    .sort((a, b) => b.date.localeCompare(a.date))

  const jumps: MeasurementJump[] = []
  for (const type of MEASUREMENT_TYPES) {
    const value = candidate.values[type]
    if (value === undefined) continue

    const previous = earlier.find((session) => session.values[type] !== undefined)
    if (!previous) continue

    const previousValue = previous.values[type] as number
    const differenceInTenths = toTenths(value) - toTenths(previousValue)
    if (Math.abs(differenceInTenths) <= MAX_JUMP_CM * TENTHS_PER_CM) continue

    jumps.push({
      type,
      previous: { date: previous.date, valueCm: previousValue },
      differenceCm: differenceInTenths / TENTHS_PER_CM,
    })
  }
  return jumps
}
