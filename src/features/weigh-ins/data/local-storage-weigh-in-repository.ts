import { z } from 'zod'
import type { KeyValueStorage } from '../../../shared/storage/json-storage'
import { isIsoDate } from '../domain/dates'
import type { IsoDate, WeighIn } from '../domain/types'
import {
  sortByDate,
  withRemoved,
  withSaved,
  withUpdated,
  type WeighInRepository,
} from './weigh-in-repository'

export const WEIGH_INS_STORAGE_KEY = 'ai-coach.weigh-ins.v1'
export const CORRUPT_SUFFIX = '.corrupt'

const STORAGE_VERSION = 1

const storedDocumentSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  entries: z.array(
    z.object({
      date: z.string().refine(isIsoDate),
      weightKg: z.number().finite(),
    }),
  ),
})

type StoredDocument = z.infer<typeof storedDocumentSchema>

export type LocalStorageRepositoryOptions = {
  /** Called once when stored data could not be read and was set aside. */
  onCorruptData?: () => void
}

/**
 * Weigh-ins in `localStorage`, as one versioned JSON document.
 *
 * Data that does not match the schema is never overwritten in place: it is
 * copied to `<key>.corrupt` first, so a bug or a manual edit cannot silently
 * destroy months of entries.
 */
export class LocalStorageWeighInRepository implements WeighInRepository {
  private readonly storage: KeyValueStorage
  private readonly options: LocalStorageRepositoryOptions

  constructor(storage: KeyValueStorage, options: LocalStorageRepositoryOptions = {}) {
    this.storage = storage
    this.options = options
  }

  async list(): Promise<WeighIn[]> {
    return this.read()
  }

  async save(entry: WeighIn): Promise<void> {
    this.write(withSaved(this.read(), entry))
  }

  async update(previousDate: IsoDate, entry: WeighIn): Promise<void> {
    this.write(withUpdated(this.read(), previousDate, entry))
  }

  async remove(date: IsoDate): Promise<void> {
    this.write(withRemoved(this.read(), date))
  }

  private read(): WeighIn[] {
    const raw = this.storage.getItem(WEIGH_INS_STORAGE_KEY)
    if (raw === null) return []

    const parsed = storedDocumentSchema.safeParse(parseJson(raw))
    if (parsed.success) return sortByDate(parsed.data.entries)

    this.setAside(raw)
    return []
  }

  private setAside(raw: string): void {
    this.storage.setItem(WEIGH_INS_STORAGE_KEY + CORRUPT_SUFFIX, raw)
    this.storage.removeItem(WEIGH_INS_STORAGE_KEY)
    this.options.onCorruptData?.()
  }

  private write(entries: WeighIn[]): void {
    const document: StoredDocument = { version: STORAGE_VERSION, entries }
    try {
      this.storage.setItem(WEIGH_INS_STORAGE_KEY, JSON.stringify(document))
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
