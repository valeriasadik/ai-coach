import type { CheckDefinition, ExerciseProfile, MeasuredStatus } from '../checks'
import { metWhen, sampleAt } from '../checks'
import { median } from '../stats'

/**
 * Distance between the ankles, in shins. In the calibration clips, level feet
 * stay under 0.2 and staggered ones start at 0.7.
 */
const LEVEL_FEET_GAP = 0.4
/** Seconds either side of the bottom where the feet are read. */
const FEET_WINDOW_SECONDS = 0.15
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

function percent(share: number): string {
  return `${Math.round(share * 100)}%`
}

function list(reps: readonly number[]): string {
  if (reps.length === 1) return `rep ${reps[0]}`
  return `reps ${reps.slice(0, -1).join(', ')} and ${reps[reps.length - 1]}`
}

const feet: CheckDefinition = {
  id: 'feet',
  label: 'Feet level',
  target: `ankles less than ${percent(LEVEL_FEET_GAP)} of a shin apart, front to back`,
  needsView: true,
  measure: ({ rep, samples }) => {
    // The far ankle is half hidden, so one frame can be wrong by a lot. The feet do
    // not move at the bottom: the median of a few frames is the same, and steadier.
    const gaps = samples
      .filter((s) => Math.abs(s.t - rep.bottomT) <= FEET_WINDOW_SECONDS)
      .map((s) => s.ankleGap)
      .filter(Number.isFinite)
    if (gaps.length === 0) return null
    const gap = median(gaps)
    return {
      status: metWhen(gap <= LEVEL_FEET_GAP),
      value: `${percent(gap)} of a shin apart`,
      raw: gap,
    }
  },
  fix: (failures, measured) =>
    `Set your feet level before you go down: in ${failures.length} of ${measured} reps one foot was ahead.`,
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
  requires: ['feet'],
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
  requires: ['feet'],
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

/**
 * The squat, filmed from the side. Check order is fix priority: feet first,
 * then position, then range, because going lower in a bad position makes it worse. Tempo and speed
 * are not technique: they are shown as information, not checked.
 */
export const SQUAT: ExerciseProfile = {
  id: 'squat',
  name: 'Squat',
  view: 'side',
  checks: [feet, trunk, depth, standUp],
}
