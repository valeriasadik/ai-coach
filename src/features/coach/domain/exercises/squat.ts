import type { CheckDefinition, ExerciseProfile, MeasuredStatus } from '../checks'
import { metWhen, sampleAt } from '../checks'

/**
 * Thigh above horizontal at the bottom. In the calibration clips, the reps
 * judged deep enough go up to 18°, the doubtful ones start at 21° and the shallow
 * ones at 27°. Where the trainer was not sure either, the app says "borderline".
 */
const DEEP_ENOUGH_DEGREES = 20
const SHALLOW_DEGREES = 26
/**
 * Below a straight leg's 180° because the model reads it bent: down to 156° in a
 * clip where the person stands tall between reps.
 */
const STANDING_KNEE_DEGREES = 155
/** Seconds after the rise to keep looking for the knee to straighten. */
const STAND_GRACE_SECONDS = 0.3
const EXTRA_LEAN_DEGREES = 5
const LOWERING_TARGET_SECONDS = 2
const SPEED_HELD_SHARE = 0.9

function list(reps: readonly number[]): string {
  if (reps.length === 1) return `rep ${reps[0]}`
  return `reps ${reps.slice(0, -1).join(', ')} and ${reps[reps.length - 1]}`
}

function depthStatus(thighAngle: number): MeasuredStatus {
  if (thighAngle < DEEP_ENOUGH_DEGREES) return 'met'
  return thighAngle > SHALLOW_DEGREES ? 'not-met' : 'borderline'
}

function describeThigh(thighAngle: number): string {
  const degrees = Math.round(thighAngle)
  if (degrees === 0) return 'Thigh level'
  return `Thigh ${Math.abs(degrees)}° ${degrees > 0 ? 'above' : 'below'} level`
}

const depth: CheckDefinition = {
  id: 'depth',
  label: 'Depth',
  target: `thigh less than ${DEEP_ENOUGH_DEGREES}° above level`,
  needsView: true,
  measure: ({ rep, samples }) => {
    // The lowest moment itself. The frames around it are already higher: their
    // median reads about 1° more, and up to 2.
    const bottom = sampleAt(samples, rep.bottomT)
    if (!bottom || !Number.isFinite(bottom.thighAngle)) return null
    return {
      status: depthStatus(bottom.thighAngle),
      value: describeThigh(bottom.thighAngle),
      raw: bottom.thighAngle,
    }
  },
  fix: (failures, measured) =>
    `Go a little lower: in ${failures.length} of ${measured} reps your hip stayed well above your knee.`,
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
