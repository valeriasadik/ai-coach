import { describe, expect, it } from 'vitest'
import { findReps } from './reps'
import type { FrameSample } from './types'

/**
 * A fake hip-height trace: `reps` smooth dips over `seconds`.
 *
 * `base` is where the hip sits standing and `depth` is how far it travels.
 * Changing them simulates the same movement filmed from a different distance,
 * which is what test 8 is for.
 */
function wave({
  reps,
  seconds = 12,
  base = 0.35,
  depth = 0.25,
  step = 0.1,
}: {
  reps: number
  seconds?: number
  base?: number
  depth?: number
  step?: number
}): FrameSample[] {
  const samples: FrameSample[] = []

  for (let t = 0; t < seconds; t += step) {
    const phase = (t / seconds) * reps * 2 * Math.PI
    samples.push({
      t: Number(t.toFixed(2)),
      hipY: base + (depth * (1 - Math.cos(phase))) / 2,
      thighAngle: 20,
      ankleGap: 0.1,
      shinLean: 25,
      kneeAngle: 170,
      trunkLean: 12,
      confidence: 0.95,
    })
  }

  return samples
}

function flat(seconds = 12, step = 0.1): FrameSample[] {
  const samples: FrameSample[] = []
  for (let t = 0; t < seconds; t += step) {
    samples.push({
      t: Number(t.toFixed(2)),
      hipY: 0.4,
      thighAngle: 20,
      ankleGap: 0.1,
      shinLean: 25,
      kneeAngle: 175,
      trunkLean: 12,
      confidence: 0.95,
    })
  }
  return samples
}

describe('findReps', () => {
  it('returns nothing for an empty clip', () => {
    expect(findReps([])).toEqual([])
  })

  it('returns nothing for someone standing still', () => {
    expect(findReps(flat())).toEqual([])
  })

  it('finds one repetition in one dip', () => {
    expect(findReps(wave({ reps: 1 }))).toHaveLength(1)
  })

  it('finds three repetitions in three dips', () => {
    expect(findReps(wave({ reps: 3 }))).toHaveLength(3)
  })

  it('does not count a small wobble as a second repetition', () => {
    const samples = wave({ reps: 1 })

    // A tiny shake partway down, the size of landmark jitter.
    for (let i = 20; i < 26; i++) {
      samples[i].hipY += i % 2 === 0 ? 0.004 : -0.004
    }

    expect(findReps(samples)).toHaveLength(1)
  })

  it('ignores a dip too shallow to be a repetition', () => {
    const samples = wave({ reps: 2, depth: 0.3 })

    // Flatten the second dip to a fraction of the first.
    const half = Math.floor(samples.length / 2)
    for (let i = half; i < samples.length; i++) {
      samples[i].hipY = 0.35 + (samples[i].hipY - 0.35) * 0.15
    }

    expect(findReps(samples)).toHaveLength(1)
  })

  it('keeps a shallow rep when one dip of the set looks much bigger', () => {
    // From a real clip: walking to the phone at the end made one rep look
    // deeper, and next to it the shallowest rep no longer counted.
    const depths = [0.11, 0.09, 0.06, 0.16, 0.13, 0.1]
    const samples = depths.flatMap((depth, i) =>
      wave({ reps: 1, seconds: 3, depth }).map((s) => ({ ...s, t: s.t + i * 3 })),
    )

    expect(findReps(samples)).toHaveLength(6)
  })

  it('puts bottomT at the lowest point, not at the start of the descent', () => {
    const samples = wave({ reps: 1, seconds: 12 })
    const [rep] = findReps(samples)

    const deepest = samples.reduce((a, b) => (b.hipY > a.hipY ? b : a))

    expect(rep.bottomT).toBeCloseTo(deepest.t, 1)
    expect(rep.startT).toBeLessThan(rep.bottomT)
    expect(rep.endT).toBeGreaterThan(rep.bottomT)
  })

  it('counts the same repetitions when the same movement is filmed closer', () => {
    // Closer to the camera: the body fills more of the frame, so the hip sits
    // elsewhere and travels further. Same three squats.
    const far = findReps(wave({ reps: 3, base: 0.4, depth: 0.12 }))
    const close = findReps(wave({ reps: 3, base: 0.2, depth: 0.45 }))

    expect(far).toHaveLength(3)
    expect(close).toHaveLength(3)
  })

  it('numbers the repetitions in order, starting at 1', () => {
    const reps = findReps(wave({ reps: 3 }))

    expect(reps.map((r) => r.index)).toEqual([1, 2, 3])
    expect(reps[0].bottomT).toBeLessThan(reps[1].bottomT)
    expect(reps[1].bottomT).toBeLessThan(reps[2].bottomT)
  })

  it('reports how far the hip travelled on each repetition', () => {
    const [rep] = findReps(wave({ reps: 1, depth: 0.25 }))

    // Smoothing takes the very tip off the peak, so this is approximate.
    expect(rep.travel).toBeGreaterThan(0.2)
    expect(rep.travel).toBeLessThan(0.26)
  })
})

/**
 * The case that the clean synthetic wave never produced, and that broke the
 * first version of findReps on real footage: the framing drifts. Walking
 * towards the camera moves every hip reading without the body squatting, and
 * an absolute depth threshold then counts standing positions as repetitions.
 */
describe('findReps with a drifting camera', () => {
  it('ignores a slow drift in framing', () => {
    const samples = wave({ reps: 3, seconds: 12 })

    // The body gradually fills more of the frame, as if walking closer.
    samples.forEach((s, i) => {
      s.hipY += (i / samples.length) * 0.18
    })

    expect(findReps(samples)).toHaveLength(3)
  })

  it('ignores standing still at the end of the clip, closer to the camera', () => {
    const samples = wave({ reps: 2, seconds: 8 })

    // Four seconds of standing, but much lower in frame than at the start.
    const last = samples[samples.length - 1].t
    for (let t = last + 0.1; t < last + 4; t += 0.1) {
      samples.push({
        t: Number(t.toFixed(2)),
        hipY: 0.52,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 172,
        trunkLean: 12,
        confidence: 0.95,
      })
    }

    expect(findReps(samples)).toHaveLength(2)
  })
})

describe('rep boundaries', () => {
  it('does not count the standing about before the first rep', () => {
    // Six seconds of standing still, then one squat. The descent is the
    // squat, not the six seconds of waiting.
    const samples: FrameSample[] = []
    for (let t = 0; t < 6; t += 0.1) {
      samples.push({
        t: Number(t.toFixed(2)),
        hipY: 0.35,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 175,
        trunkLean: 8,
        confidence: 0.95,
      })
    }
    for (let t = 6; t < 10; t += 0.1) {
      const phase = ((t - 6) / 4) * 2 * Math.PI
      samples.push({
        t: Number(t.toFixed(2)),
        hipY: 0.35 + (0.25 * (1 - Math.cos(phase))) / 2,
        thighAngle: 20,
        ankleGap: 0.1,
        shinLean: 25,
        kneeAngle: 120,
        trunkLean: 20,
        confidence: 0.95,
      })
    }

    const [rep] = findReps(samples)

    expect(rep).toBeDefined()
    expect(rep.descentSeconds).toBeLessThan(2.5)
    expect(rep.startT).toBeGreaterThan(5.5)
  })

  it('does not count settling into place as lowering', () => {
    // Two seconds of sinking 3% of the rep, as when bracing, then one second down.
    const SETTLE_SECONDS = 2
    const settling = Array.from({ length: SETTLE_SECONDS * 10 }, (_, i) => ({
      ...flat(0.1)[0],
      t: i / 10,
      hipY: 0.35 + 0.0075 * (i / (SETTLE_SECONDS * 10)),
    }))
    const squat = wave({ reps: 1, seconds: 2, base: 0.3575, depth: 0.25 })
    const [rep] = findReps([
      ...settling,
      ...squat.map((s) => ({ ...s, t: Number((s.t + SETTLE_SECONDS).toFixed(2)) })),
    ])

    expect(rep.bottomT).toBeCloseTo(3, 1)
    expect(rep.descentSeconds).toBeLessThanOrEqual(1.1)
    expect(rep.descentSeconds).toBeGreaterThan(0.7)
  })

  it('keeps the descent and the ascent roughly even on an even rep', () => {
    const [rep] = findReps(wave({ reps: 1, seconds: 8 }))

    const ratio = rep.descentSeconds / rep.ascentSeconds
    expect(ratio).toBeGreaterThan(0.6)
    expect(ratio).toBeLessThan(1.6)
  })
})
