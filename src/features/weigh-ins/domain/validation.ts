import { differenceInCalendarDays, parseISO } from 'date-fns'
import { z } from 'zod'
import { MAX_DAILY_JUMP_KG, MAX_WEIGHT_DECIMALS, MAX_WEIGHT_KG, MIN_WEIGHT_KG } from './constants'
import { isIsoDate, type IsoDate } from '../../../shared/dates/iso-date'
import { countDecimals, parseDecimalInput } from '../../../shared/numbers/decimal-input'
import type { WeighIn } from './types'

const RANGE_MESSAGE = `Enter a weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`

/**
 * Schema for the weigh-in form: raw text in, a `WeighIn` out.
 *
 * `today` is a parameter rather than read from the clock, so "not in the
 * future" is testable without faking time.
 */
export function createWeighInSchema(today: IsoDate) {
  const date = z
    .string()
    .refine(isIsoDate, { error: 'Enter a valid date.' })
    .refine((value) => value <= today, { error: 'The date cannot be in the future.' })

  const weight = z
    .string()
    .trim()
    .min(1, { error: 'Enter your weight.', abort: true })
    .refine((value) => parseDecimalInput(value) !== null, {
      error: 'Enter a number, for example 79.5.',
      abort: true,
    })
    .refine((value) => countDecimals(value) <= MAX_WEIGHT_DECIMALS, {
      error: `Use at most ${MAX_WEIGHT_DECIMALS} decimals.`,
      abort: true,
    })
    .transform((value) => parseDecimalInput(value) as number)
    .pipe(
      z
        .number()
        .min(MIN_WEIGHT_KG, { error: RANGE_MESSAGE })
        .max(MAX_WEIGHT_KG, { error: RANGE_MESSAGE }),
    )

  return z
    .object({ date, weight })
    .transform(({ date, weight }): WeighIn => ({ date, weightKg: weight }))
}

export type WeighInFormInput = z.input<ReturnType<typeof createWeighInSchema>>

export type PlausibilityWarning = {
  nearest: WeighIn
  /** Candidate minus nearest, in kg, rounded to the input precision. */
  differenceKg: number
}

/** Weights have at most two decimals, so whole hundredths compare exactly. */
const HUNDREDTHS_PER_KG = 100

function toHundredths(kg: number): number {
  return Math.round(kg * HUNDREDTHS_PER_KG)
}

/**
 * A warning when the new weight is far from the nearest logged day.
 *
 * Meant to catch typing mistakes, never to block: the caller still lets the
 * user save. The entry on the candidate's own date is ignored because it is
 * about to be replaced, and so is `ignoreDate`, the original date of an entry
 * being edited.
 */
export function findPlausibilityWarning(
  entries: readonly WeighIn[],
  candidate: WeighIn,
  options: { ignoreDate?: IsoDate } = {},
): PlausibilityWarning | null {
  const nearest = findNearest(
    entries.filter((entry) => entry.date !== candidate.date && entry.date !== options.ignoreDate),
    candidate.date,
  )
  if (!nearest) return null

  const differenceInHundredths = toHundredths(candidate.weightKg) - toHundredths(nearest.weightKg)
  if (Math.abs(differenceInHundredths) <= MAX_DAILY_JUMP_KG * HUNDREDTHS_PER_KG) return null

  return { nearest, differenceKg: differenceInHundredths / HUNDREDTHS_PER_KG }
}

/** Closest by calendar distance; on a tie the earlier day wins. */
function findNearest(entries: readonly WeighIn[], date: IsoDate): WeighIn | null {
  const target = parseISO(date)
  let best: WeighIn | null = null
  let bestDistance = Infinity

  for (const entry of entries) {
    const distance = Math.abs(differenceInCalendarDays(parseISO(entry.date), target))
    const isCloser = distance < bestDistance
    const winsTie = distance === bestDistance && best !== null && entry.date < best.date
    if (isCloser || winsTie) {
      best = entry
      bestDistance = distance
    }
  }

  return best
}
