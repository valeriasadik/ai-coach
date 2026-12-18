/**
 * The part of the Web Storage API the app uses. Taking this instead of
 * `window.localStorage` lets tests pass a plain in-memory object and lets the
 * app survive browsers where storage is missing or blocked.
 */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const PROBE_KEY = 'ai-coach.storage-probe'

/**
 * `localStorage` if it can actually be written to, otherwise `null`.
 *
 * Merely reading `window.localStorage` throws in some privacy modes, and in
 * others it exists but every write fails, so the only honest check is a write.
 */
export function getBrowserStorage(): KeyValueStorage | null {
  try {
    const storage = window.localStorage
    storage.setItem(PROBE_KEY, PROBE_KEY)
    storage.removeItem(PROBE_KEY)
    return storage
  } catch {
    return null
  }
}

/** A `KeyValueStorage` that lives in memory. For tests, and as a stand-in when the browser has none. */
export function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  snapshot(): Record<string, string>
} {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, String(value))
    },
    removeItem: (key) => {
      values.delete(key)
    },
    snapshot: () => Object.fromEntries(values),
  }
}
