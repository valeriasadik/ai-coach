import { z } from 'zod'
import { isIsoDate, type IsoDate } from '../../../shared/dates/iso-date'
import { MAX_CM, MAX_CM_DECIMALS, MIN_CM } from '../../measurements/domain/constants'
import {
  MEASUREMENT_TYPES,
  type MeasurementSession,
  type MeasurementType,
} from '../../measurements/domain/types'
import { MAX_WEIGHT_DECIMALS, MAX_WEIGHT_KG, MIN_WEIGHT_KG } from '../../weigh-ins/domain/constants'
import type { WeighIn } from '../../weigh-ins/domain/types'

export const BACKUP_FORMAT = 'ai-coach-backup'
export const BACKUP_VERSION = 1

export type Backup = {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  exportedAt: string
  weighIns: WeighIn[]
  measurements: MeasurementSession[]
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
    version: z.literal(BACKUP_VERSION, { error: `is not supported (expected ${BACKUP_VERSION})` }),
    exportedAt: z.string(),
    weighIns: z.array(z.strictObject({ date, weightKg: kilograms }, { error: unknownField })),
    measurements: z.array(z.strictObject({ date, values }, { error: unknownField })),
  })
}

function unknownField(issue: { code?: string; keys?: string[] }): string | undefined {
  if (issue.code !== 'unrecognized_keys') return undefined
  return `has an unknown field "${(issue.keys ?? []).join('", "')}"`
}

/**
 * Checked on the raw file rather than in the schema: zod skips an array's
 * refinements while any of its items is invalid, and a repeated date should
 * be reported together with every other problem.
 */
function findDuplicateDates(json: unknown): string[] {
  if (!json || typeof json !== 'object') return []
  const problems: string[] = []
  for (const section of ['weighIns', 'measurements'] as const) {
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

  const { weighIns, measurements, exportedAt } = result.data
  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt,
      weighIns: [...weighIns].sort(byDate),
      measurements: [...measurements].sort(byDate),
    },
  }
}

/** `["weighIns", 3, "weightKg"]` becomes "Weigh-in 4, weightKg". */
function describePath(path: readonly PropertyKey[]): string {
  const [section, index, ...rest] = path
  const names: Record<string, string> = {
    weighIns: 'Weigh-in',
    measurements: 'Measurement session',
  }
  if (typeof section !== 'string') return 'The file'
  if (!(section in names)) return `"${section}"`
  if (typeof index !== 'number') return `"${section}"`
  return [`${names[section]} ${index + 1}`, ...rest.map(String)].join(', ')
}

function byDate(a: { date: string }, b: { date: string }): number {
  return a.date.localeCompare(b.date)
}

export function createBackup(
  weighIns: readonly WeighIn[],
  measurements: readonly MeasurementSession[],
  now: Date,
): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    weighIns: [...weighIns].sort(byDate),
    measurements: [...measurements].sort(byDate),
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
