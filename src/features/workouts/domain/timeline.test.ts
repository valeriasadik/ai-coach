import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../../test/demo-plan'
import type { ExerciseId } from './exercises'
import { isAfterBreak, lastUsual, timelineFor, type SessionPoint } from './timeline'
import type { LoggedExercise, WorkoutSession } from './workout-session'

function workout(date: string, exercise: Partial<LoggedExercise> = {}): WorkoutSession {
  return {
    date,
    workoutId: 'day-a',
    exercises: [
      { exerciseId: 'barbell-squat', unit: 'kg', sets: [{ value: 45, reps: 8 }], ...exercise },
    ],
  }
}

function logged(exerciseId: ExerciseId, exercise: Partial<LoggedExercise>): SessionPoint {
  return timelineFor(exerciseId, null, [workout('2027-01-02', { exerciseId, ...exercise })])[0]
}

describe('timelineFor', () => {
  it('puts the numbered sessions first and then the logged ones by date', () => {
    const sessions = [workout('2027-01-09'), workout('2027-01-02')]
    expect(timelineFor('barbell-squat', DEMO_PLAN, sessions).map((point) => point.when)).toEqual([
      { number: 1 },
      { number: 2 },
      { number: 3 },
      { date: '2027-01-02' },
      { date: '2027-01-09' },
    ])
  })

  it('takes the heaviest set, with the reps done at that load, and keeps the others', () => {
    const sets = [
      { value: 40, reps: 10 },
      { value: 45, reps: 8 },
      { value: 45, reps: 6 },
    ]
    expect(logged('barbell-squat', { sets })).toMatchObject({
      load: { value: 45, unit: 'kg' },
      reps: [8, 6],
      otherSets: [{ load: { value: 40, unit: 'kg' }, reps: 10 }],
    })
  })

  it('counts the add-on weight, and takes the least assistance as the hardest', () => {
    const plates = [
      { value: 3, reps: 10 },
      { value: 3, extraKg: 2.3, reps: 8 },
    ]
    expect(logged('barbell-squat', { unit: 'plates', sets: plates }).load.extraKg).toBe(2.3)

    const assisted = [
      { value: 40, reps: 8 },
      { value: 35, reps: 5 },
    ]
    expect(logged('assisted-pull-up', { sets: assisted }).load.value).toBe(35)
  })

  it('leaves out sessions where the exercise was not done', () => {
    const notDone = workout('2027-01-02', { sets: [{ value: 45 }] })
    expect(timelineFor('barbell-squat', null, [notDone])).toEqual([])
    expect(timelineFor('deadlift', DEMO_PLAN, [workout('2027-01-02')])).toEqual([])
  })
})

describe('lastUsual', () => {
  const point = (value: number, differentSetup = false): SessionPoint => ({
    when: { number: value },
    load: { value, unit: 'kg' },
    reps: [],
    otherSets: [],
    differentSetup,
  })

  it('takes the newest one', () => {
    expect(lastUsual([point(40), point(45)])?.load.value).toBe(45)
  })

  it('skips a different setup (criterion 3)', () => {
    expect(lastUsual([point(40), point(70, true)])?.load.value).toBe(40)
  })

  it('falls back to a different setup when there is nothing else', () => {
    expect(lastUsual([point(60, true), point(70, true)])?.load.value).toBe(70)
  })

  it('is null for an exercise never done', () => {
    expect(lastUsual([])).toBeNull()
  })
})

describe('isAfterBreak', () => {
  it('is true with no dated workout, and from the 15th day', () => {
    expect(isAfterBreak('day-a', [], '2027-01-16')).toBe(true)
    expect(isAfterBreak('day-a', [workout('2027-01-02')], '2027-01-16')).toBe(false)
    expect(isAfterBreak('day-a', [workout('2027-01-02')], '2027-01-17')).toBe(true)
  })

  it('does not count another workout, the same day, or a workout with nothing done', () => {
    const empty = workout('2027-01-15', { sets: [{ value: 45 }] })
    expect(isAfterBreak('day-b', [workout('2027-01-15')], '2027-01-16')).toBe(true)
    expect(isAfterBreak('day-a', [workout('2027-01-16')], '2027-01-16')).toBe(true)
    expect(isAfterBreak('day-a', [empty], '2027-01-16')).toBe(true)
  })
})
