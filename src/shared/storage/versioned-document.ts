import type { z } from 'zod'
import type { KeyValueStorage } from './json-storage'

export const CORRUPT_SUFFIX = '.corrupt'
const STORAGE_VERSION = 1

export type VersionedDocumentOptions<T extends object> = {
  /** Versioned key, for example `ai-coach.weigh-ins.v1`. */
  key: string
  /** Validates the document's content, without its version. */
  schema: z.ZodType<T>
  /** Called when stored data could not be read and was set aside. */
  onCorruptData?: () => void
}

/**
 * One versioned JSON document in `localStorage`.
 *
 * Data that does not match the schema is never overwritten in place: it is
 * copied to `<key>.corrupt` first, so a bug or a manual edit cannot silently
 * destroy months of entries.
 */
export class VersionedDocument<T extends object> {
  private readonly storage: KeyValueStorage
  private readonly options: VersionedDocumentOptions<T>

  constructor(storage: KeyValueStorage, options: VersionedDocumentOptions<T>) {
    this.storage = storage
    this.options = options
  }

  /** `null` when nothing is stored, or when what is stored had to be set aside. */
  read(): T | null {
    const raw = this.storage.getItem(this.options.key)
    if (raw === null) return null

    const json = parseJson(raw)
    if (hasCurrentVersion(json)) {
      const parsed = this.options.schema.safeParse(json)
      if (parsed.success) return parsed.data
    }

    this.setAside(raw)
    return null
  }

  write(content: T): void {
    const document = { version: STORAGE_VERSION, ...content }
    try {
      this.storage.setItem(this.options.key, JSON.stringify(document))
    } catch (cause) {
      throw new Error('Could not save on this device. Storage may be full or blocked.', { cause })
    }
  }

  private setAside(raw: string): void {
    this.storage.setItem(this.options.key + CORRUPT_SUFFIX, raw)
    this.storage.removeItem(this.options.key)
    this.options.onCorruptData?.()
  }
}

function hasCurrentVersion(json: unknown): boolean {
  return (
    typeof json === 'object' &&
    json !== null &&
    'version' in json &&
    json.version === STORAGE_VERSION
  )
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}
