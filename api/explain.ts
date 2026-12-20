import type { IncomingMessage, ServerResponse } from 'node:http'
import Anthropic from '@anthropic-ai/sdk'

/**
 * Turn the set's numbers into a sentence a lifter would want to read.
 *
 * The judgement is already made before this function runs: src/lib/analysis.ts
 * decided which rep was deepest, which was fastest and how far the others fell
 * behind. Nothing here measures anything. The model only writes.
 *
 * That split is the whole architecture. A model that decides cannot be tested
 * and cannot be explained; a model that phrases can be swapped, disabled, or
 * run out of budget without the product losing a feature.
 */

/** Refuse anything larger: a set is reps, not a database. */
const MAX_REPS = 40

/** Short on purpose - this is a caption, not an essay. Three sentences fit easily. */
const MAX_TOKENS = 250

/**
 * The cheapest current model. It only puts numbers that were already computed
 * into words; nothing here needs a larger model (spec 007, G).
 */
export const MODEL = 'claude-haiku-5-5'

const SYSTEM = `You write one short paragraph for someone who has just finished a set of squats.

You are given measurements that have already been computed from their video. Your job is to put them into plain, encouraging, concrete language. You are not analysing anything.

Rules:
- Two or three sentences. No lists, no headings, no preamble.
- Use only the numbers you are given. Never invent, recompute or estimate a number.
- Every figure is relative to THIS person's own best rep in THIS set. There is no universal standard for a correct squat, because anatomy differs. Never imply one.
- Never diagnose, never mention injury or risk, never give medical advice.
- Speak to them directly, in the second person.
- If the set held up well, say so plainly rather than inventing a problem.
- Describe what the numbers show, and stop. Do NOT suggest what to do next, do not tell them to change anything, and do not give training advice of any kind. The measurements are testable; advice is not, and nothing here knows what is right for this person's body.`

type Rep = {
  index: number
  depthRatio: number
  speedRatio: number
  kneeAngle: number
}

type Payload = {
  reps: Rep[]
  deepestRep: number | null
  fastestRep: number | null
  meanConfidence: number
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Rebuild the payload from numbers only.
 *
 * Nothing the browser sends is copied into the prompt as text - every field is
 * read, checked that it is a finite number, and written out again by this
 * function. A caller cannot smuggle instructions into the prompt through a
 * field we never read as a string.
 */
export function parsePayload(body: unknown): Payload | null {
  if (typeof body !== 'object' || body === null) return null

  const raw = body as Record<string, unknown>
  if (!Array.isArray(raw.reps) || raw.reps.length === 0 || raw.reps.length > MAX_REPS) {
    return null
  }

  const reps: Rep[] = []

  for (const entry of raw.reps) {
    if (typeof entry !== 'object' || entry === null) return null
    const r = entry as Record<string, unknown>

    if (
      !isFiniteNumber(r.index) ||
      !isFiniteNumber(r.depthRatio) ||
      !isFiniteNumber(r.speedRatio) ||
      !isFiniteNumber(r.kneeAngle)
    ) {
      return null
    }

    reps.push({
      index: Math.round(r.index),
      depthRatio: r.depthRatio,
      speedRatio: r.speedRatio,
      kneeAngle: r.kneeAngle,
    })
  }

  return {
    reps,
    deepestRep: isFiniteNumber(raw.deepestRep) ? Math.round(raw.deepestRep) : null,
    fastestRep: isFiniteNumber(raw.fastestRep) ? Math.round(raw.fastestRep) : null,
    meanConfidence: isFiniteNumber(raw.meanConfidence) ? raw.meanConfidence : 0,
  }
}

export function describe(payload: Payload): string {
  const lines = payload.reps.map((rep) => {
    const depth = Math.round(rep.depthRatio * 100)
    const speed = Math.round(rep.speedRatio * 100)
    return `Rep ${rep.index}: depth ${depth}% of the best rep, rise speed ${speed}% of the fastest rep, knee angle ${Math.round(rep.kneeAngle)} degrees at the bottom.`
  })

  // No "the best rep was number N" line. Two reps can tie at the top - this
  // set has two at 100% rise speed - and naming one of them states something
  // the measurements do not support. 100% already means "the best here".
  return [
    `A set of ${payload.reps.length} squats, measured from a side-on video.`,
    'Each figure is a percentage of the best repetition in this same set, so 100% marks the best and there can be more than one.',
    '',
    ...lines,
    '',
    'A smaller knee angle means a deeper squat. A falling rise speed across a set usually means fatigue.',
  ].join('\n')
}

type NodeRequest = IncomingMessage & { body?: unknown }

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(body))
}

/** Vercel may hand us a parsed body, or none at all. Handle both. */
async function readBody(req: NodeRequest): Promise<unknown> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') return JSON.parse(req.body)
    return req.body
  }

  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)

  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw) return null

  return JSON.parse(raw)
}

/**
 * Vercel's Node runtime calls this with (req, res), not with a Web Request.
 * Getting that wrong does not produce an error: the handler throws before it
 * writes anything, nothing ever responds, and the request hangs until the
 * platform times it out. A hang is the signature of a handler that threw.
 */
export default async function handler(req: NodeRequest, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    return send(res, 405, { error: 'Use POST.' })
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return send(res, 503, {
      error: 'The explanation service is not configured on this deployment.',
    })
  }

  let body: unknown
  try {
    body = await readBody(req)
  } catch {
    return send(res, 400, { error: 'Send JSON.' })
  }

  const payload = parsePayload(body)
  if (!payload) {
    return send(res, 400, { error: 'That does not look like an analysed set.' })
  }

  try {
    const client = new Anthropic()

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM,
      messages: [{ role: 'user', content: describe(payload) }],
    })

    if (response.stop_reason === 'refusal') {
      return send(res, 502, { error: 'The model declined to answer.' })
    }

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim()

    if (!text) {
      return send(res, 502, { error: 'The model returned nothing.' })
    }

    return send(res, 200, { text })
  } catch (error) {
    // Never hand the client an API error verbatim: it can carry account
    // details, and the person reading it cannot act on any of it.
    console.error('[explain]', error)
    return send(res, 502, { error: 'Could not write the explanation. Try again.' })
  }
}
