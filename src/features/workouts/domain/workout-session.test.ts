import { describe, expect, it } from 'vitest'
import {
  countDoneSets,
  doneSets,
  workoutSessionSchema,
  type LoggedExercise,
  type WorkoutSession,
} from './workout-session'

const SQUAT: LoggedExercise = {
  exerciseId: 'barbell-squat',
  unit: 'kg',
  sets: [{ value: 45, reps: 8 }, { value: 45, reps: 6 }, { value: 45 }],
}
const SESSION: WorkoutSession = { date: '2027-01-02', workoutId: 'day-a', exercises: [SQUAT] }

function problems(session: unknown): string[] {
  const result = workoutSessionSchema.safeParse(session)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('workoutSessionSchema', () => {
  it('accepts a workout with a set that is not finished yet', () => {
    expect(workoutSessionSchema.parse(SESSION)).toEqual(SESSION)
  })

  it.each([
    ['a load over the limit', { sets: [{ value: 501 }] }, 'must be 0–500'],
    ['a third decimal', { sets: [{ value: 1.255 }] }, 'has more than 2 decimals'],
    ['half a rep', { sets: [{ reps: 7.5 }] }, 'must be a whole number, 0–100'],
    ['no sets', { sets: [] }, 'is empty'],
    ['a unit it does not know', { unit: 'stone' }, 'must be one of: kg, lb, plates'],
    ['an empty note', { note: ' ' }, 'is empty'],
  ])('rejects %s', (_name, change, message) => {
    expect(problems({ ...SESSION, exercises: [{ ...SQUAT, ...change }] })).toEqual([message])
  })

  it('rejects the same exercise twice, and a workout without exercises', () => {
    expect(problems({ ...SESSION, exercises: [SQUAT, SQUAT] })).toEqual(['repeats an exercise'])
    expect(problems({ ...SESSION, exercises: [] })).toEqual(['is empty'])
  })
})

describe('doneSets', () => {
  it('leaves out rows without reps, without load, or with no reps lifted', () => {
    const sets = [{ value: 45, reps: 8 }, { value: 45 }, { reps: 8 }, { value: 50, reps: 0 }]
    expect(doneSets({ ...SQUAT, sets })).toEqual([{ load: { value: 45, unit: 'kg' }, reps: 8 }])
  })

  it('keeps body weight and the add-on weight', () => {
    const sets = [
      { value: 0, reps: 12 },
      { value: 3, extraKg: 2.3, reps: 10 },
    ]
    expect(doneSets({ ...SQUAT, unit: 'plates', sets })).toEqual([
      { load: { value: 0, unit: 'plates' }, reps: 12 },
      { load: { value: 3, unit: 'plates', extraKg: 2.3 }, reps: 10 },
    ])
  })

  it('counts them for the whole workout', () => {
    expect(countDoneSets(SESSION)).toBe(2)
  })
})
