import type { Muscle } from './muscles'

/**
 * What the number on the machine means. On an assisted machine it is the help
 * you get, so a smaller number is a harder set.
 */
export type LoadMeaning = 'lifted' | 'assistance'

export type Exercise = {
  name: string
  /** Muscles that do most of the work. */
  primary: readonly Muscle[]
  /** Muscles that help. */
  secondary: readonly Muscle[]
  loadMeaning: LoadMeaning
}

function lifted(
  name: string,
  primary: readonly Muscle[],
  secondary: readonly Muscle[] = [],
): Exercise {
  return { name, primary, secondary, loadMeaning: 'lifted' }
}

/**
 * Common gym exercises. The muscles are general anatomy chosen by hand, not
 * measured on anyone. Sets, loads and demo links belong to a person's training
 * plan, which is imported and never kept here.
 */
export const EXERCISES = {
  'barbell-squat': lifted('Barbell squat', ['quads', 'glutes'], ['adductors', 'lower-back']),
  'incline-dumbbell-press': lifted('Incline dumbbell press', ['chest'], ['front-delts', 'triceps']),
  'single-leg-press': lifted('Single-leg press', ['quads', 'glutes'], ['adductors', 'hamstrings']),
  'cable-lateral-raise': lifted('Single-arm cable lateral raise', ['side-delts'], ['upper-back']),
  'leg-extension': lifted('Leg extension with a pause', ['quads']),
  'cable-triceps-extension': lifted('Cable triceps extension from behind', ['triceps']),
  'romanian-deadlift': lifted(
    'Romanian deadlift, 2 s pause at the bottom',
    ['hamstrings', 'glutes'],
    ['lower-back', 'forearms'],
  ),
  'seated-leg-curl': lifted('Seated leg curl', ['hamstrings'], ['calves']),
  'assisted-pull-up': {
    name: 'Assisted pull-up',
    primary: ['lats'],
    secondary: ['biceps', 'upper-back'],
    loadMeaning: 'assistance',
  },
  'dumbbell-row': lifted('Dumbbell row', ['lats', 'upper-back'], ['biceps', 'rear-delts']),
  'barbell-hip-thrust': lifted('Barbell hip thrust', ['glutes'], ['hamstrings', 'adductors']),
  'incline-dumbbell-curl': lifted('Incline dumbbell curl', ['biceps'], ['forearms']),
  'hip-adduction': lifted('Hip adduction machine', ['adductors']),
  'leg-press': lifted('Leg press', ['quads', 'glutes'], ['adductors', 'hamstrings']),
  'high-incline-dumbbell-press': lifted(
    'High-incline dumbbell press',
    ['front-delts', 'chest'],
    ['triceps', 'side-delts'],
  ),
  'machine-dip': lifted('Machine dip', ['triceps', 'chest'], ['front-delts']),
  'bulgarian-split-squat': lifted(
    'Bulgarian split squat with dumbbells',
    ['quads', 'glutes'],
    ['adductors', 'hamstrings'],
  ),
  'machine-lateral-raise': lifted('Machine lateral raise', ['side-delts'], ['upper-back']),
  deadlift: lifted(
    'Deadlift',
    ['glutes', 'hamstrings', 'lower-back'],
    ['quads', 'upper-back', 'forearms'],
  ),
  'lat-pulldown': lifted('Lat pulldown, overhand grip', ['lats'], ['biceps', 'upper-back']),
  'lying-leg-curl': lifted('Lying leg curl, 2 s pause at the top', ['hamstrings'], ['calves']),
  'chest-supported-row': lifted(
    'Chest-supported machine row, neutral grip',
    ['upper-back', 'lats'],
    ['biceps', 'rear-delts'],
  ),
  'glute-leg-press': lifted('Leg press, glute focus', ['glutes'], ['hamstrings', 'quads']),
  'face-pull': lifted('High cable face pull', ['rear-delts', 'upper-back'], ['side-delts']),
} satisfies Record<string, Exercise>

export type ExerciseId = keyof typeof EXERCISES

export function isExerciseId(value: string): value is ExerciseId {
  return Object.hasOwn(EXERCISES, value)
}

export function exerciseById(id: ExerciseId): Exercise {
  return EXERCISES[id]
}
