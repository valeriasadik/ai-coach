import { z } from 'zod'
import type { IsoDate } from '../dates/iso-date'
import { isIsoDate } from '../dates/iso-date'
import type { KeyValueStorage } from './json-storage'
import { VersionedDocument } from './versioned-document'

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

export type LocalStorageDatedRecordOptions<T extends DatedRecord> = {
  /** Versioned key, for example `ai-coach.weigh-ins.v1`. */
  key: string
  /** Validates each stored record. Its `date` must be an ISO date. */
  itemSchema: z.ZodType<T>
  /** Called when stored data could not be read and was set aside. */
  onCorruptData?: () => void
}

/** Records in `localStorage`, as one versioned JSON document. */
export class LocalStorageDatedRecordRepository<
  T extends DatedRecord,
> implements DatedRecordRepository<T> {
  private readonly document: VersionedDocument<{ entries: T[] }>

  constructor(
    storage: KeyValueStorage,
    { key, itemSchema, onCorruptData }: LocalStorageDatedRecordOptions<T>,
  ) {
    const schema = z.object({
      entries: z.array(
        itemSchema.refine((item) => isIsoDate(item.date), { error: 'Invalid date' }),
      ),
    })
    this.document = new VersionedDocument(storage, { key, schema, onCorruptData })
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
    return sortByDate(this.document.read()?.entries ?? [])
  }

  private write(entries: T[]): void {
    this.document.write({ entries })
  }
}
