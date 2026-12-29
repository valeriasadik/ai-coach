import { z } from 'zod'
import { isIsoDate, type IsoDate } from '../../../shared/dates/iso-date'
import { unknownField } from '../../../shared/validation/unknown-field'
import { MAX_CM, MAX_CM_DECIMALS, MIN_CM } from '../../measurements/domain/constants'
import {
  MEASUREMENT_TYPES,
  type MeasurementSession,
  type MeasurementType,
} from '../../measurements/domain/types'
import { MAX_WEIGHT_DECIMALS, MAX_WEIGHT_KG, MIN_WEIGHT_KG } from '../../weigh-ins/domain/constants'
import type { WeighIn } from '../../weigh-ins/domain/types'
import { trainingPlanSchema, type TrainingPlan } from '../../workouts/domain/training-plan'
import { workoutSessionSchema, type WorkoutSession } from '../../workouts/domain/workout-session'

export const BACKUP_FORMAT = 'ai-coach-backup'
/** Version 2 added the training plan and the logged workouts. */
export const BACKUP_VERSION = 2
const READABLE_VERSIONS: readonly number[] = [1, BACKUP_VERSION]

/** Everything the app stores, which is what a complete backup holds. */
export type BackupContent = {
  weighIns: WeighIn[]
  measurements: MeasurementSession[]
  /** `null` when the file has none, and then importing leaves the current plan alone. */
  trainingPlan: TrainingPlan | null
  workouts: WorkoutSession[]
}

export type Backup = BackupContent & {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  exportedAt: string
}

/** Decimals of a number as it would be typed: 79.75 has 2. */
export function decimalsOf(value: number): number {
  const [, fraction = ''] = String(value).split('.')
  return fraction.length
}

/** The same limits as the forms, so an import cannot store what typing could not. */
function createBackupSchema(today: IsoDate) {
  const date = z
    .string()
    .refine(isIsoDate, { error: 'is not a valid YYYY-MM-DD date', abort: true })
    .refine((value) => value <= today, { error: 'is in the future' })

  const kilograms = z
    .number()
    .min(MIN_WEIGHT_KG, { error: `must be ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg` })
    .max(MAX_WEIGHT_KG, { error: `must be ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg` })
    .refine((value) => decimalsOf(value) <= MAX_WEIGHT_DECIMALS, {
      error: `has more than ${MAX_WEIGHT_DECIMALS} decimals`,
    })

  const centimetres = z
    .number()
    .min(MIN_CM, { error: `must be ${MIN_CM}–${MAX_CM} cm` })
    .max(MAX_CM, { error: `must be ${MIN_CM}–${MAX_CM} cm` })
    .refine((value) => decimalsOf(value) <= MAX_CM_DECIMALS, {
      error: `has more than ${MAX_CM_DECIMALS} decimal`,
    })

  const values = z
    .strictObject(
      Object.fromEntries(MEASUREMENT_TYPES.map((type) => [type, centimetres.optional()])) as Record<
        MeasurementType,
        z.ZodOptional<typeof centimetres>
      >,
      { error: unknownField },
    )
    .refine((value) => Object.keys(value).length > 0, { error: 'has no measurements' })

  return z.object({
    format: z.literal(BACKUP_FORMAT, { error: `is not "${BACKUP_FORMAT}"` }),
    version: z.number().refine((version) => READABLE_VERSIONS.includes(version), {
      error: `is not supported (expected ${READABLE_VERSIONS.join(' or ')})`,
    }),
    exportedAt: z.string(),
    weighIns: z.array(z.strictObject({ date, weightKg: kilograms }, { error: unknownField })),
    measurements: z.array(z.strictObject({ date, values }, { error: unknownField })),
    trainingPlan: trainingPlanSchema.nullish(),
    workouts: z.array(workoutSessionSchema.extend({ date })).optional(),
  })
}

/**
 * Checked on the raw file rather than in the schema: zod skips an array's
 * refinements while any of its items is invalid, and a repeated date should
 * be reported together with every other problem.
 */
function findDuplicateDates(json: unknown): string[] {
  if (!json || typeof json !== 'object') return []
  const problems: string[] = []
  for (const section of ['weighIns', 'measurements', 'workouts'] as const) {
    const records: unknown = (json as Record<string, unknown>)[section]
    if (!Array.isArray(records)) continue
    const seen = new Set<unknown>()
    records.forEach((record: unknown, index) => {
      const date =
        record && typeof record === 'object' ? (record as { date?: unknown }).date : undefined
      if (typeof date !== 'string') return
      if (seen.has(date))
        problems.push(`${describePath([section, index])} repeats the date ${date}.`)
      seen.add(date)
    })
  }
  return problems
}

export type ParseResult = { ok: true; backup: Backup } | { ok: false; problems: string[] }

/**
 * Reads a backup file's text. Every problem is reported with where it is, so a
 * hand-edited file can be fixed without guessing.
 */
export function parseBackup(text: string, today: IsoDate): ParseResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, problems: ['The file is not valid JSON.'] }
  }

  const result = createBackupSchema(today).safeParse(json)
  const duplicates = findDuplicateDates(json)
  if (!result.success || duplicates.length > 0) {
    const issues = result.success ? [] : result.error.issues
    return {
      ok: false,
      problems: [
        ...issues.map((issue) => `${describePath(issue.path)} ${issue.message}.`),
        ...duplicates,
      ],
    }
  }

  const { weighIns, measurements, trainingPlan, workouts = [], exportedAt } = result.data
  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt,
      weighIns: [...weighIns].sort(byDate),
      measurements: [...measurements].sort(byDate),
      trainingPlan: trainingPlan ?? null,
      workouts: [...workouts].sort(byDate),
    },
  }
}

/** What one item of each list in the file is called. */
const ITEM_NAMES: Record<string, string> = {
  weighIns: 'weigh-in',
  measurements: 'measurement session',
  warmUp: 'warm-up item',
  workouts: 'workout',
  exercises: 'exercise',
  earlier: 'earlier session',
  reps: 'set',
  sets: 'set',
}

/**
 * `["weighIns", 3, "weightKg"]` becomes "Weigh-in 4, weightKg", and
 * `["trainingPlan", "workouts", 0, "exercises", 2, "sets"]` becomes
 * "Training plan, workout 1, exercise 3, sets".
 */
function describePath(path: readonly PropertyKey[]): string {
  if (path.length === 0) return 'The file'
  const [section, ...inside] = path
  if (section !== 'trainingPlan' && typeof inside[0] !== 'number') return `"${String(section)}"`

  const steps =
    section === 'trainingPlan' ? ['training plan', ...describeSteps(inside)] : describeSteps(path)
  const text = steps.join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** A list name followed by a position reads as one step, counted from 1 as people do. */
function describeSteps(path: readonly PropertyKey[]): string[] {
  return path.flatMap((step, index) => {
    if (typeof step === 'number') return []
    const position = path[index + 1]
    if (typeof position !== 'number') return [String(step)]
    return [`${ITEM_NAMES[String(step)] ?? String(step)} ${position + 1}`]
  })
}

function byDate(a: { date: string }, b: { date: string }): number {
  return a.date.localeCompare(b.date)
}

export function createBackup(content: BackupContent, now: Date): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    weighIns: [...content.weighIns].sort(byDate),
    measurements: [...content.measurements].sort(byDate),
    trainingPlan: content.trainingPlan,
    workouts: [...content.workouts].sort(byDate),
  }
}

export type MergeCount = { added: number; replaced: number; unchanged: number }

/**
 * What an import will do to one kind of record: new dates are added, a date
 * that exists with different content is replaced, an identical one is left.
 */
export function countMerge<T extends { date: IsoDate }>(
  existing: readonly T[],
  incoming: readonly T[],
): MergeCount {
  const byExistingDate = new Map(existing.map((record) => [record.date, record]))
  const count: MergeCount = { added: 0, replaced: 0, unchanged: 0 }
  for (const record of incoming) {
    const current = byExistingDate.get(record.date)
    if (!current) count.added += 1
    else if (sameRecord(current, record)) count.unchanged += 1
    else count.replaced += 1
  }
  return count
}

/** What an import will do to the training plan, which is replaced whole. */
export type PlanChange = 'added' | 'replaced' | 'unchanged'

export function planChange(existing: TrainingPlan | null, incoming: TrainingPlan): PlanChange {
  if (!existing) return 'added'
  return sameRecord(existing, incoming) ? 'unchanged' : 'replaced'
}

/** Records are plain JSON data; key order is normalised before comparing. */
function sameRecord(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b)
}

function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => a.localeCompare(b)))
      : inner,
  )
}

export function backupFileName(today: IsoDate): string {
  return `ai-coach-backup-${today}.json`
}
