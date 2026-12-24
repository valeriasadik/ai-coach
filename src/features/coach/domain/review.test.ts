import { describe, expect, it } from 'vitest'
import { repScore, type RepChecks } from './checks'
import { SQUAT } from './exercises/squat'
import { chooseFix } from './fix'
import { atReviewRate, reviewSet } from './review'
import type { FramePoint, FrameSample, FramingFrame } from './types'

const SIZE = { width: 1080, height: 1920 }

type SetShape = {
  reps?: number
  /** Seconds per rep: half of it is the lowering. */
  period?: number
  /** Thigh above horizontal at the bottom, degrees. */
  bottomThigh?: number
  confidence?: number
  /** Extra trunk lean on the last rep, degrees. */
  lastRepLean?: number
}

/** A side-on squat set, sampled ten times a second, with a second still at each end. */
function squatSet(shape: SetShape = {}): FrameSample[] {
  const { reps = 4, period = 5, bottomThigh = 10, confidence = 0.95, lastRepLean = 0 } = shape
  const standing = 0.45
  const travel = 0.15
  const standingThigh = 85
  const samples: FrameSample[] = []
  const total = reps * period + 2
  for (let t = 0; t <= total + 1e-9; t += 0.1) {
    const moving = t > 1 && t < total - 1
    const depth = moving ? (1 - Math.cos(((t - 1) / period) * 2 * Math.PI)) / 2 : 0
    const repIndex = Math.floor((t - 1) / period)
    samples.push({
      t: Number(t.toFixed(2)),
      hipY: standing + travel * depth,
      thighAngle: standingThigh + (bottomThigh - standingThigh) * depth,
      kneeAngle: 175 - 105 * depth,
      trunkLean: 10 + 25 * depth + (repIndex === reps - 1 ? lastRepLean * depth : 0),
      confidence,
    })
  }
  return samples
}

/** Framing frames for a well-filmed side view, or a front-on one. */
function frames(view: 'side' | 'front' = 'side', seconds = 30): FramingFrame[] {
  const half = view === 'side' ? 0.015 : 0.125
  return Array.from({ length: seconds * 10 }, (_, i) => {
    const points: FramePoint[] = Array.from({ length: 33 }, () => ({
      x: 0.5,
      y: 0.5,
      visibility: 0.95,
    }))
    points[0] = { x: 0.5, y: 0.15, visibility: 0.95 }
    points[11] = { x: 0.5 - half, y: 0.35, visibility: 0.95 }
    points[12] = { x: 0.5 + half, y: 0.35, visibility: 0.95 }
    points[23] = { x: 0.5 - half, y: 0.55, visibility: 0.95 }
    points[24] = { x: 0.5 + half, y: 0.55, visibility: 0.95 }
    points[27] = { x: 0.5, y: 0.85, visibility: 0.95 }
    points[28] = { x: 0.5, y: 0.85, visibility: 0.6 }
    return { t: i / 10, points }
  })
}

function statuses(rep: RepChecks): Record<string, string> {
  return Object.fromEntries(rep.checks.map((check) => [check.id, check.status]))
}

describe('reviewSet (squat)', () => {
  it('meets every check on a deep, controlled set and has nothing to fix', () => {
    const review = reviewSet({ samples: squatSet(), frames: frames(), size: SIZE })
    expect(review.reps).toHaveLength(4)
    for (const rep of review.reps) {
      expect(statuses(rep)).toEqual({
        depth: 'met',
        standUp: 'met',
        trunk: 'met',
        lowering: 'met',
        speed: 'met',
      })
      expect(repScore(rep)).toBe(100)
    }
    expect(review.fix).toEqual({
      kind: 'none',
      text: 'Nothing to fix in this set: every check that could be measured was met.',
    })
  })

  it('picks depth before tempo when a set is both shallow and fast', () => {
    const review = reviewSet({
      samples: squatSet({ period: 2.4, bottomThigh: 35 }),
      frames: frames(),
      size: SIZE,
    })
    expect(statuses(review.reps[0])).toMatchObject({ depth: 'not-met', lowering: 'not-met' })
    expect(review.fix).toEqual({
      kind: 'fix',
      checkId: 'depth',
      text: 'Go a little lower: in 4 of 4 reps your hip stayed well above your knee.',
    })
  })

  it('does not ask to go lower when the depth is borderline', () => {
    const review = reviewSet({
      samples: squatSet({ bottomThigh: 23 }),
      frames: frames(),
      size: SIZE,
    })
    expect(statuses(review.reps[0])).toMatchObject({ depth: 'borderline' })
    expect(review.reps[0]).toMatchObject({ met: 4, judged: 4, borderline: 1 })
    expect(review.fix?.kind).toBe('none')
  })

  it('names the reps that leaned more', () => {
    const review = reviewSet({
      samples: squatSet({ lastRepLean: 12 }),
      frames: frames(),
      size: SIZE,
    })
    expect(review.reps.map((rep) => statuses(rep).trunk)).toEqual(['met', 'met', 'met', 'not-met'])
    expect(review.reps[3].checks.find((c) => c.id === 'trunk')?.value).toBe('47°, +12°')
    // One rep in four is under the "a third of the reps" bar: not the fix.
    expect(review.fix?.kind).toBe('none')
  })

  it('does not pretend to measure side-view checks on a front-on clip', () => {
    const review = reviewSet({
      samples: squatSet({ bottomThigh: 35 }),
      frames: frames('front'),
      size: SIZE,
    })
    expect(review.framing.ready).toBe(false)
    expect(statuses(review.reps[0])).toMatchObject({ depth: 'not-measured', trunk: 'not-measured' })
    expect(review.reps[0]).toMatchObject({ judged: 3, met: 3 })
    // The shallow depth cannot be seen from the front, so it is not the fix.
    expect(review.fix?.kind).toBe('none')
  })

  it('measures nothing when the joints were guessed', () => {
    const review = reviewSet({
      samples: squatSet({ confidence: 0.3 }),
      frames: frames(),
      size: SIZE,
    })
    expect(review.reps.every((rep) => rep.judged === 0)).toBe(true)
    expect(review.reps.map(repScore)).toEqual([null, null, null, null])
    expect(review.fix).toEqual({
      kind: 'unmeasured',
      text: 'Nothing could be measured reliably. Fix the set-up above and film again.',
    })
  })

  it('reports lowering time and phases per rep', () => {
    const review = reviewSet({ samples: squatSet({ period: 3 }), frames: frames(), size: SIZE })
    const first = review.analysis.reps[0]
    expect(first.descentSeconds).toBeGreaterThan(1.2)
    expect(first.descentSeconds).toBeLessThanOrEqual(1.8)
    expect(first.pauseSeconds).toBeGreaterThan(0)
    expect(review.fix).toMatchObject({ kind: 'fix', checkId: 'lowering' })
    expect(review.fix?.text).toMatch(/^Lower slower: 1\.\d s down on average, aim for 2 s\.$/)
  })
})

describe('reviewSet reads only the set', () => {
  const WALK_SECONDS = 3
  const set = squatSet()
  const setEnd = WALK_SECONDS + set[set.length - 1].t

  /** The same set with a walk from the phone before it and back to it after. */
  function filmedAlone(): { samples: FrameSample[]; frames: FramingFrame[] } {
    const walk = (from: number): FrameSample[] =>
      Array.from({ length: WALK_SECONDS * 10 }, (_, i) => ({
        ...set[0],
        t: Number((from + i / 10).toFixed(2)),
        // Each step near the phone moves the hip more than a squat does.
        hipY: 0.45 + 0.3 * Math.sin((i / 10) * Math.PI) ** 2,
      }))
    const middle = set.map((s) => ({ ...s, t: Number((s.t + WALK_SECONDS).toFixed(2)) }))
    const samples = [...walk(0), ...middle, ...walk(setEnd + 0.1)]

    const shape = frames('side', 1)[0].points
    const near = shape.map((p) => ({
      ...p,
      x: 0.5 + (p.x - 0.5) * 1.5,
      y: 0.9 + (p.y - 0.85) * 1.5,
    }))
    return {
      samples,
      frames: samples.map(({ t }) => ({
        t,
        points: t < WALK_SECONDS || t > setEnd ? near : shape,
      })),
    }
  }

  it('gives the same reps, checks, set-up and fix as the clip without the walks', () => {
    const alone = reviewSet({ ...filmedAlone(), size: SIZE })
    const trimmed = reviewSet({ samples: set, frames: frames(), size: SIZE })

    expect(alone.window).toEqual({ start: WALK_SECONDS, end: setEnd })
    expect(alone.analysis.reps).toHaveLength(4)
    expect(alone.reps.map(statuses)).toEqual(trimmed.reps.map(statuses))
    expect(alone.framing).toEqual(trimmed.framing)
    expect(alone.fix).toEqual(trimmed.fix)
  })

  it('reads the whole clip when no set can be told apart', () => {
    const review = reviewSet({ samples: set, frames: frames('side', 1), size: SIZE })
    expect(review.window).toBeNull()
    expect(review.analysis.reps).toHaveLength(4)
  })
})

describe('chooseFix', () => {
  it('ignores a single odd rep in a long set', () => {
    const reps: RepChecks[] = [1, 2, 3, 4, 5, 6].map((rep) => ({
      rep,
      met: rep === 6 ? 4 : 5,
      judged: 5,
      borderline: 0,
      checks: SQUAT.checks.map((definition) => ({
        id: definition.id,
        label: definition.label,
        target: definition.target,
        status: definition.id === 'lowering' && rep === 6 ? 'not-met' : 'met',
        value: '',
        raw: 1.5,
      })),
    }))
    expect(chooseFix(SQUAT, reps).kind).toBe('none')
  })
})

describe('atReviewRate', () => {
  it('gives the same reps at 30 frames a second as at 10', () => {
    const ten = squatSet()
    const thirty: typeof ten = []
    for (let i = 0; i < ten.length - 1; i++) {
      const a = ten[i]
      const b = ten[i + 1]
      for (const k of [0, 1 / 3, 2 / 3]) {
        thirty.push({
          ...a,
          t: Number((a.t + k * 0.1).toFixed(4)),
          hipY: a.hipY + (b.hipY - a.hipY) * k,
          kneeAngle: a.kneeAngle + (b.kneeAngle - a.kneeAngle) * k,
        })
      }
    }
    expect(atReviewRate(thirty).length).toBeCloseTo(ten.length - 1, -1)
    const at10 = reviewSet({ samples: ten, frames: frames(), size: SIZE })
    const at30 = reviewSet({ samples: thirty, frames: frames(), size: SIZE })
    expect(at30.analysis.reps.map((r) => r.bottomT)).toEqual(
      at10.analysis.reps.map((r) => r.bottomT),
    )
  })
})
