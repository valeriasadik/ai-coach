import { z } from 'zod'
import type { IsoDate } from '../dates/iso-date'
import { isIsoDate } from '../dates/iso-date'
import type { KeyValueStorage } from './json-storage'

/** Anything kept as at most one record per calendar date: a weigh-in, a measurement session. */
export type DatedRecord = { date: IsoDate }

/**
 * Where dated records live. Async on purpose even though the first
 * implementation is synchronous `localStorage`: the backend in M4 replaces the
 * implementation and nothing that depends on this interface has to change.
 */
export interface DatedRecordRepository<T extends DatedRecord> {
  /** All records, oldest first. */
  list(): Promise<T[]>
  /** Insert, or replace the record with the same date. */
  save(record: T): Promise<void>
  /**
   * Replace the record dated `previousDate` with `record` in one step. The date
   * may change; an existing record on the new date is replaced.
   */
  update(previousDate: IsoDate, record: T): Promise<void>
  remove(date: IsoDate): Promise<void>
}

export function sortByDate<T extends DatedRecord>(records: readonly T[]): T[] {
  return [...records].sort((a, b) => a.date.localeCompare(b.date))
}

export function withSaved<T extends DatedRecord>(records: readonly T[], record: T): T[] {
  return sortByDate([...records.filter((item) => item.date !== record.date), record])
}

export function withRemoved<T extends DatedRecord>(records: readonly T[], date: IsoDate): T[] {
  return records.filter((item) => item.date !== date)
}

export function withUpdated<T extends DatedRecord>(
  records: readonly T[],
  previousDate: IsoDate,
  record: T,
): T[] {
  return withSaved(withRemoved(records, previousDate), record)
}

/** Records are plain data; a deep copy keeps callers from mutating what is stored. */
function copy<T>(value: T): T {
  return structuredClone(value)
}

/** Keeps records for the lifetime of the page. Used in tests and when the browser has no storage. */
export class InMemoryDatedRecordRepository<
  T extends DatedRecord,
> implements DatedRecordRepository<T> {
  private records: T[]

  constructor(initial: readonly T[] = []) {
    this.records = sortByDate(copy([...initial]))
  }

  async list(): Promise<T[]> {
    return copy(this.records)
  }

  async save(record: T): Promise<void> {
    this.records = withSaved(this.records, copy(record))
  }

  async update(previousDate: IsoDate, record: T): Promise<void> {
    this.records = withUpdated(this.records, previousDate, copy(record))
  }

  async remove(date: IsoDate): Promise<void> {
    this.records = withRemoved(this.records, date)
  }
}

export const CORRUPT_SUFFIX = '.corrupt'
const STORAGE_VERSION = 1

export type LocalStorageDatedRecordOptions<T extends DatedRecord> = {
  /** Versioned key, for example `ai-coach.weigh-ins.v1`. */
  key: string
  /** Validates each stored record. Its `date` must be an ISO date. */
  itemSchema: z.ZodType<T>
  /** Called when stored data could not be read and was set aside. */
  onCorruptData?: () => void
}

/**
 * Records in `localStorage`, as one versioned JSON document.
 *
 * Data that does not match the schema is never overwritten in place: it is
 * copied to `<key>.corrupt` first, so a bug or a manual edit cannot silently
 * destroy months of entries.
 */
export class LocalStorageDatedRecordRepository<
  T extends DatedRecord,
> implements DatedRecordRepository<T> {
  private readonly storage: KeyValueStorage
  private readonly options: LocalStorageDatedRecordOptions<T>
  private readonly documentSchema: z.ZodType<{ version: number; entries: T[] }>

  constructor(storage: KeyValueStorage, options: LocalStorageDatedRecordOptions<T>) {
    this.storage = storage
    this.options = options
    this.documentSchema = z.object({
      version: z.literal(STORAGE_VERSION),
      entries: z.array(
        options.itemSchema.refine((item) => isIsoDate(item.date), { error: 'Invalid date' }),
      ),
    })
  }

  async list(): Promise<T[]> {
    return this.read()
  }

  async save(record: T): Promise<void> {
    this.write(withSaved(this.read(), record))
  }

  async update(previousDate: IsoDate, record: T): Promise<void> {
    this.write(withUpdated(this.read(), previousDate, record))
  }

  async remove(date: IsoDate): Promise<void> {
    this.write(withRemoved(this.read(), date))
  }

  private read(): T[] {
    const raw = this.storage.getItem(this.options.key)
    if (raw === null) return []

    const parsed = this.documentSchema.safeParse(parseJson(raw))
    if (parsed.success) return sortByDate(parsed.data.entries)

    this.setAside(raw)
    return []
  }

  private setAside(raw: string): void {
    this.storage.setItem(this.options.key + CORRUPT_SUFFIX, raw)
    this.storage.removeItem(this.options.key)
    this.options.onCorruptData?.()
  }

  private write(entries: T[]): void {
    const document = { version: STORAGE_VERSION, entries }
    try {
      this.storage.setItem(this.options.key, JSON.stringify(document))
    } catch (cause) {
      throw new Error('Could not save on this device. Storage may be full or blocked.', { cause })
    }
  }
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}
