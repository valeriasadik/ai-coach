/** The muscles the body figure can show, from the front of the body to the back, top to bottom. */
export const MUSCLES = [
  'chest',
  'front-delts',
  'side-delts',
  'biceps',
  'forearms',
  'abs',
  'quads',
  'adductors',
  'rear-delts',
  'upper-back',
  'triceps',
  'lats',
  'lower-back',
  'glutes',
  'hamstrings',
  'calves',
] as const

export type Muscle = (typeof MUSCLES)[number]

export const MUSCLE_LABELS: Record<Muscle, string> = {
  chest: 'Chest',
  'front-delts': 'Front shoulders',
  'side-delts': 'Side shoulders',
  biceps: 'Biceps',
  forearms: 'Forearms',
  abs: 'Abs',
  quads: 'Quads',
  adductors: 'Inner thighs',
  'rear-delts': 'Rear shoulders',
  'upper-back': 'Upper back',
  triceps: 'Triceps',
  lats: 'Lats',
  'lower-back': 'Lower back',
  glutes: 'Glutes',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
}
