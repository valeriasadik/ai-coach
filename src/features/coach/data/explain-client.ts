import type { SetAnalysis } from '../domain/analysis'

/**
 * How many explanations one browser may ask for in a day.
 *
 * This is a courtesy limit, not a security control: anyone can clear their own
 * storage. It exists so ordinary use cannot run up a bill by accident. Real
 * abuse needs a server-side limit, and that needs somewhere to keep state,
 * which this deployment does not have yet.
 */
export const DAILY_LIMIT = 10

const STORAGE_KEY = 'ai-coach.explanations'
const CACHE_KEY = 'ai-coach.explanations.cache'
/** Enough for a few weeks of sets; older answers are dropped first. */
const CACHE_SIZE = 30

type Tally = { day: string; used: number }

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function readTally(): Tally {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { day: today(), used: 0 }

    const parsed = JSON.parse(raw) as Partial<Tally>
    if (parsed.day !== today() || typeof parsed.used !== 'number') {
      return { day: today(), used: 0 }
    }

    return { day: parsed.day, used: parsed.used }
  } catch {
    // Private windows and blocked storage both throw. Neither is a reason to
    // break the page.
    return { day: today(), used: 0 }
  }
}

function writeTally(tally: Tally): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tally))
  } catch {
    // Nothing to do: the limit simply does not persist for this visitor.
  }
}

export function explanationsLeft(): number {
  return Math.max(0, DAILY_LIMIT - readTally().used)
}

type Cache = { key: string; text: string }[]

function readCache(): Cache {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]')
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is Cache[number] =>
            typeof entry?.key === 'string' && typeof entry?.text === 'string',
        )
      : []
  } catch {
    return []
  }
}

function writeCache(cache: Cache): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache.slice(-CACHE_SIZE)))
  } catch {
    // Without storage every explanation is simply a fresh request.
  }
}

/** FNV-1a: a short, stable key for a payload. Not security, just identity. */
export function payloadKey(payload: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16)
}

function buildPayload(analysis: SetAnalysis): string {
  return JSON.stringify({
    reps: analysis.reps.map((rep) => ({
      index: rep.index,
      depthRatio: rep.depthRatio,
      speedRatio: rep.speedRatio,
      kneeAngle: rep.kneeAngle,
    })),
    deepestRep: analysis.deepestRep,
    fastestRep: analysis.fastestRep,
    meanConfidence: analysis.meanConfidence,
  })
}

/**
 * Ask the server to put the set into words.
 *
 * Only numbers are sent. The video never leaves the device, and neither does
 * anything that could identify the person in it.
 */
export async function explainSet(analysis: SetAnalysis): Promise<string> {
  // Same set, same words: answer from the cache and spend nothing.
  const payload = buildPayload(analysis)
  const key = payloadKey(payload)
  const cached = readCache().find((entry) => entry.key === key)
  if (cached) return cached.text

  if (explanationsLeft() <= 0) {
    throw new Error(
      `That is ${DAILY_LIMIT} explanations today. The measurements above keep working - come back tomorrow for the words.`,
    )
  }

  const response = await fetch('/api/explain', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: payload,
  })

  const body = (await response.json().catch(() => ({}))) as { text?: string; error?: string }

  if (!response.ok || !body.text) {
    throw new Error(body.error ?? 'Could not write the explanation.')
  }

  const tally = readTally()
  writeTally({ day: tally.day, used: tally.used + 1 })
  writeCache([...readCache().filter((entry) => entry.key !== key), { key, text: body.text }])

  return body.text
}
