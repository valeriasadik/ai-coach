import type { CheckDefinition, ExerciseProfile } from '../checks'
import { metWhen, sampleAt } from '../checks'

/** Hip y may sit this far above knee y (fraction of frame) and still count as level. */
const DEPTH_TOLERANCE = 0.01
const STANDING_KNEE_DEGREES = 160
/** Seconds after the rise to keep looking for the knee to straighten. */
const STAND_GRACE_SECONDS = 0.3
const EXTRA_LEAN_DEGREES = 5
const LOWERING_TARGET_SECONDS = 2
const SPEED_HELD_SHARE = 0.9

function list(reps: readonly number[]): string {
  if (reps.length === 1) return `rep ${reps[0]}`
  return `reps ${reps.slice(0, -1).join(', ')} and ${reps[reps.length - 1]}`
}

const depth: CheckDefinition = {
  id: 'depth',
  label: 'Hip to knee height',
  target: 'hip level with the knee',
  needsView: true,
  measure: ({ rep, samples }) => {
    const bottom = sampleAt(samples, rep.bottomT)
    if (!bottom || !Number.isFinite(bottom.kneeY) || !Number.isFinite(bottom.hipY)) return null
    // y grows downwards: a hip lower than the knee has the larger y.
    const gap = bottom.kneeY - bottom.hipY
    const met = gap <= DEPTH_TOLERANCE
    return {
      status: metWhen(met),
      value: met ? 'Hip at knee height or lower' : 'Hip above knee height',
      raw: gap,
    }
  },
  fix: (failures, measured) =>
    `Go a little lower: in ${failures.length} of ${measured} reps your hip stayed above knee height.`,
}

const standUp: CheckDefinition = {
  id: 'standUp',
  label: 'Full stand at the top',
  target: `knee ${STANDING_KNEE_DEGREES}° or straighter`,
  needsView: false,
  measure: ({ rep, samples }) => {
    const after = samples.filter(
      (s) =>
        s.t >= rep.bottomT && s.t <= rep.endT + STAND_GRACE_SECONDS && Number.isFinite(s.kneeAngle),
    )
    if (after.length === 0) return null
    const straightest = Math.max(...after.map((s) => s.kneeAngle))
    return {
      status: metWhen(straightest >= STANDING_KNEE_DEGREES),
      value: `${Math.round(straightest)}°`,
      raw: straightest,
    }
  },
  fix: (failures, measured) => {
    const bent = Math.round(Math.min(...failures.map((f) => f.raw)))
    return `Stand all the way up between reps: in ${failures.length} of ${measured} reps your knee stopped at ${bent}°.`
  },
}

const trunk: CheckDefinition = {
  id: 'trunk',
  label: 'Trunk like your most upright rep',
  target: `within ${EXTRA_LEAN_DEGREES}° of it`,
  needsView: true,
  measure: ({ rep, set }) => {
    const leans = set.reps.map((r) => r.trunkLean).filter(Number.isFinite)
    if (leans.length === 0 || !Number.isFinite(rep.trunkLean)) return null
    const extra = rep.trunkLean - Math.min(...leans)
    return {
      status: metWhen(extra <= EXTRA_LEAN_DEGREES),
      value:
        extra < 0.5
          ? `${Math.round(rep.trunkLean)}°, the most upright`
          : `${Math.round(rep.trunkLean)}°, +${Math.round(extra)}°`,
      raw: extra,
    }
  },
  fix: (failures) => {
    const most = Math.round(Math.max(...failures.map((f) => f.raw)))
    return `Keep your chest as upright as your best rep: ${list(failures.map((f) => f.rep))} leaned up to ${most}° more.`
  },
}

const lowering: CheckDefinition = {
  id: 'lowering',
  label: 'Lowering',
  target: `at least ${LOWERING_TARGET_SECONDS} s`,
  needsView: false,
  measure: ({ rep }) => {
    if (!Number.isFinite(rep.descentSeconds) || rep.descentSeconds <= 0) return null
    return {
      status: metWhen(rep.descentSeconds >= LOWERING_TARGET_SECONDS),
      value: `${rep.descentSeconds.toFixed(1)} s`,
      raw: rep.descentSeconds,
    }
  },
  fix: (failures) => {
    const average = failures.reduce((sum, f) => sum + f.raw, 0) / failures.length
    return `Lower slower: ${average.toFixed(1)} s down on average, aim for ${LOWERING_TARGET_SECONDS} s.`
  },
}

const speed: CheckDefinition = {
  id: 'speed',
  label: 'Rise speed held',
  target: `${Math.round(SPEED_HELD_SHARE * 100)}% of your fastest rep or more`,
  needsView: false,
  measure: ({ rep }) => {
    if (!Number.isFinite(rep.speedRatio) || rep.speedRatio <= 0) return null
    return {
      status: metWhen(rep.speedRatio >= SPEED_HELD_SHARE),
      value: `${Math.round(rep.speedRatio * 100)}%`,
      raw: rep.speedRatio,
    }
  },
  fix: (failures) => {
    const first = failures[0]
    const slowest = Math.min(...failures.map((f) => f.raw))
    return `Your rise slowed from rep ${first.rep}, down to ${Math.round(slowest * 100)}% of your fastest. That is where the set got hard: note it for your next set.`
  },
}

/**
 * The squat, filmed from the side. Check order is fix priority: range of
 * motion first, then position, then tempo, then fatigue.
 */
export const SQUAT: ExerciseProfile = {
  id: 'squat',
  name: 'Squat',
  view: 'side',
  checks: [depth, standUp, trunk, lowering, speed],
}
