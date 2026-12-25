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
  /** Distance between the ankles on the first rep, in shins. */
  firstRepAnkleGap?: number
  confidence?: number
  /** Extra trunk lean on the last rep, degrees. */
  lastRepLean?: number
}

/** A side-on squat set, sampled ten times a second, with a second still at each end. */
function squatSet(shape: SetShape = {}): FrameSample[] {
  const {
    reps = 4,
    period = 5,
    bottomThigh = 10,
    firstRepAnkleGap = 0.1,
    confidence = 0.95,
    lastRepLean = 0,
  } = shape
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
      shinLean: 20 * depth,
      ankleGap: repIndex === 0 ? firstRepAnkleGap : 0.1,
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
        feet: 'met',
        balance: 'met',
        depth: 'met',
        standUp: 'met',
      })
      expect(repScore(rep)).toBe(100)
    }
    expect(review.fix).toEqual({
      kind: 'none',
      text: 'Nothing to fix in this set: every check that could be measured was met.',
    })
  })

  it('asks to go lower when every rep is shallow', () => {
    const review = reviewSet({
      samples: squatSet({ bottomThigh: 35 }),
      frames: frames(),
      size: SIZE,
    })
    expect(statuses(review.reps[0])).toMatchObject({ depth: 'not-met' })
    expect(review.fix).toEqual({
      kind: 'fix',
      checkId: 'depth',
      text: 'Go a little lower: in 4 of 4 reps your hip stayed well above your knee.',
    })
  })

  it('fixes the feet first, and does not judge the rest of that rep', () => {
    const review = reviewSet({
      samples: squatSet({ reps: 3, bottomThigh: 35, firstRepAnkleGap: 0.8 }),
      frames: frames(),
      size: SIZE,
    })
    expect(statuses(review.reps[0])).toEqual({
      feet: 'not-met',
      balance: 'not-measured',
      depth: 'not-measured',
      standUp: 'met',
    })
    expect(statuses(review.reps[1])).toMatchObject({ feet: 'met', depth: 'not-met' })
    expect(review.fix).toEqual({
      kind: 'fix',
      checkId: 'feet',
      text: 'Set your feet level before you go down: in 1 of 3 reps one foot was ahead.',
    })
  })

  it('fixes the position before the depth', () => {
    const review = reviewSet({
      samples: squatSet({ reps: 2, bottomThigh: 35, lastRepLean: 40 }),
      frames: frames(),
      size: SIZE,
    })
    expect(statuses(review.reps[1])).toMatchObject({ depth: 'not-met', balance: 'not-met' })
    expect(review.fix).toEqual({
      kind: 'fix',
      checkId: 'balance',
      text: 'Keep your chest up: in 1 of 2 reps it fell forward while your hips stayed back.',
    })
  })

  it('does not ask to go lower when the depth is borderline', () => {
    const review = reviewSet({
      samples: squatSet({ bottomThigh: 23 }),
      frames: frames(),
      size: SIZE,
    })
    expect(statuses(review.reps[0])).toMatchObject({ depth: 'borderline' })
    expect(review.reps[0]).toMatchObject({ met: 3, judged: 3, borderline: 1 })
    expect(review.fix?.kind).toBe('none')
  })

  it('judges each rep on its own, not against the most upright one', () => {
    const review = reviewSet({
      samples: squatSet({ lastRepLean: -30 }),
      frames: frames(),
      size: SIZE,
    })
    expect(review.reps.map((rep) => statuses(rep).balance)).toEqual(['met', 'met', 'met', 'met'])
  })

  it('does not make one rep with the chest down the fix of a longer set', () => {
    const review = reviewSet({
      samples: squatSet({ lastRepLean: 40 }),
      frames: frames(),
      size: SIZE,
    })
    expect(review.reps.map((rep) => statuses(rep).balance)).toEqual([
      'met',
      'met',
      'met',
      'not-met',
    ])
    // One rep in four is under the "a third of the reps" bar.
    expect(review.fix?.kind).toBe('none')
  })

  it('does not pretend to measure side-view checks on a front-on clip', () => {
    const review = reviewSet({
      samples: squatSet({ bottomThigh: 35 }),
      frames: frames('front'),
      size: SIZE,
    })
    expect(review.framing.ready).toBe(false)
    expect(statuses(review.reps[0])).toMatchObject({
      depth: 'not-measured',
      balance: 'not-measured',
    })
    expect(review.reps[0]).toMatchObject({ judged: 1, met: 1 })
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
  })

  it('gives the same checks, score and fix whatever the tempo', () => {
    const review = (period: number) =>
      reviewSet({ samples: squatSet({ period }), frames: frames(), size: SIZE })
    const slow = review(5)
    const fast = review(2)

    expect(fast.analysis.reps[0].descentSeconds).toBeLessThan(1.2)
    expect(fast.reps.map(statuses)).toEqual(slow.reps.map(statuses))
    expect(fast.reps.map(repScore)).toEqual(slow.reps.map(repScore))
    expect(fast.fix).toEqual(slow.fix)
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
      met: rep === 6 ? 3 : 4,
      judged: 4,
      borderline: 0,
      checks: SQUAT.checks.map((definition) => ({
        id: definition.id,
        label: definition.label,
        target: definition.target,
        status: definition.id === 'depth' && rep === 6 ? 'not-met' : 'met',
        value: '',
        raw: 30,
      })),
    }))
    expect(chooseFix(SQUAT, reps).kind).toBe('none')
  })
})

describe('atReviewRate', () => {
  it('keeps the same moments at either accuracy, also after the body was lost', () => {
    const every = (step: number) =>
      Array.from({ length: Math.round(2 / step) + 1 }, (_, i) => ({
        t: Number((i * step).toFixed(3)),
      })).filter(({ t }) => t < 0.95 || t > 1.35)

    const best = atReviewRate(every(1 / 30))
    expect(best).toEqual(atReviewRate(every(1 / 10)))
    expect(best).toHaveLength(17)
  })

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
