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
 * Trunk lean minus shin lean at the bottom. A limit from our own clips, not from
 * science: the reps judged good go up to 43° and those with the chest down start
 * at 45°. That is less than the model's noise, so in between it is borderline.
 */
const CHEST_UP_DEGREES = 43
const CHEST_DOWN_DEGREES = 45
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

function percent(share: number): string {
  return `${Math.round(share * 100)}%`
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

/** For checks with a borderline range between clearly good and clearly not. */
function lowIsGood(value: number, metBelow: number, notMetAbove: number): MeasuredStatus {
  if (value < metBelow) return 'met'
  return value > notMetAbove ? 'not-met' : 'borderline'
}

function describeBalance(difference: number): string {
  const degrees = Math.round(difference)
  if (degrees === 0) return 'Trunk in line with shin'
  return `Trunk ${Math.abs(degrees)}° ${degrees > 0 ? 'more' : 'less'} forward than shin`
}

/**
 * A trunk much further forward than the shin means the chest fell and the hips
 * stayed back. Each rep is judged on its own: comparing with the most upright one
 * made a whole set look bad when that one was odd.
 */
const balance: CheckDefinition = {
  id: 'balance',
  label: 'Chest up',
  target: `trunk less than ${CHEST_UP_DEGREES}° more forward than shin`,
  needsView: true,
  requires: ['feet'],
  measure: ({ rep, samples }) => {
    const bottom = sampleAt(samples, rep.bottomT)
    if (!bottom) return null
    const difference = bottom.trunkLean - bottom.shinLean
    if (!Number.isFinite(difference)) return null
    return {
      status: lowIsGood(difference, CHEST_UP_DEGREES, CHEST_DOWN_DEGREES),
      value: describeBalance(difference),
      raw: difference,
    }
  },
  fix: (failures, measured) =>
    `Keep your chest up: in ${failures.length} of ${measured} reps it fell forward while your hips stayed back.`,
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
      status: lowIsGood(bottom.thighAngle, DEEP_ENOUGH_DEGREES, SHALLOW_DEGREES),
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

/**
 * The squat, filmed from the side. Check order is fix priority: feet first,
 * then position, then range, because going lower in a bad position makes it worse. Tempo and speed
 * are not technique: they are shown as information, not checked.
 */
export const SQUAT: ExerciseProfile = {
  id: 'squat',
  name: 'Squat',
  view: 'side',
  checks: [feet, balance, depth, standUp],
}
