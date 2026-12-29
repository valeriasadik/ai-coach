import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../../test/demo-plan'
import type { ExerciseId } from './exercises'
import {
  addSet,
  changeNote,
  changeSet,
  changeUnit,
  logExercise,
  removeLastSet,
  startExercise,
} from './logging'
import { lastUsual, timelineFor } from './timeline'
import { workoutSessionSchema, type LoggedExercise } from './workout-session'

function start(exerciseId: ExerciseId, sets = 3): LoggedExercise {
  return startExercise(exerciseId, sets, lastUsual(timelineFor(exerciseId, DEMO_PLAN, [])))
}

const loads = (exercise: LoggedExercise) => exercise.sets.map((set) => set.value)

describe('startExercise', () => {
  it('fills every set with the last load and leaves the reps empty (criterion 2)', () => {
    expect(start('barbell-squat')).toEqual({
      exerciseId: 'barbell-squat',
      unit: 'kg',
      sets: [{ value: 45 }, { value: 45 }, { value: 45 }],
    })
  })

  it('takes the last comparable load, not the one from another machine (criterion 3)', () => {
    expect(loads(start('dumbbell-row', 2))).toEqual([10, 10])
  })

  it('starts empty for an exercise never done, or only done on another machine', () => {
    expect(start('face-pull', 2)).toMatchObject({ unit: 'kg', sets: [{}, {}] })
    const elsewhere = {
      when: { number: 1 },
      load: { value: 9, unit: 'plates' as const },
      reps: [],
      otherSets: [],
      differentSetup: true,
    }
    expect(startExercise('face-pull', 1, elsewhere)).toMatchObject({ unit: 'plates', sets: [{}] })
  })
})

describe('changing the rows', () => {
  it('gives a new load to the next sets that are not done yet', () => {
    const second = changeSet(start('barbell-squat'), 1, { value: 47.5 })
    expect(loads(second)).toEqual([45, 47.5, 47.5])
  })

  it('leaves alone the sets already done and those with their own load', () => {
    const done = changeSet(start('barbell-squat', 4), 1, { reps: 8 })
    const lighter = changeSet(done, 3, { value: 30 })
    expect(loads(changeSet(lighter, 0, { value: 50 }))).toEqual([50, 45, 50, 30])
  })

  it('does not copy the reps to other sets', () => {
    const { sets } = changeSet(start('barbell-squat'), 0, { reps: 8 })
    expect(sets.map((set) => set.reps)).toEqual([8, undefined, undefined])
  })

  it('adds a set with the last load, and always keeps one', () => {
    const one = start('barbell-squat', 1)
    expect(loads(addSet(one))).toEqual([45, 45])
    expect(removeLastSet(addSet(one)).sets).toHaveLength(1)
    expect(removeLastSet(one).sets).toHaveLength(1)
    expect(addSet(start('barbell-squat', 20)).sets).toHaveLength(20)
  })

  it('clears the loads not used yet when the unit changes', () => {
    const done = changeSet(start('barbell-squat'), 0, { reps: 8 })
    expect(changeUnit(done, 'plates')).toMatchObject({
      unit: 'plates',
      sets: [{ value: 45, reps: 8 }, {}, {}],
    })
  })
})

describe('logExercise', () => {
  const key = { date: '2027-01-02', workoutId: 'day-a' }
  const squat = start('barbell-squat')
  const row = start('dumbbell-row', 2)

  it('starts a workout, adds exercises and replaces them in place', () => {
    const first = logExercise(null, key, squat)
    expect(first).toEqual({ ...key, exercises: [squat] })

    const changed = changeSet(squat, 0, { reps: 8 })
    const both = logExercise(logExercise(first, key, row), key, changed)
    expect(both.exercises).toEqual([changed, row])
  })

  it('never stores a note that could not be read back', () => {
    const spaces = logExercise(null, key, changeNote(squat, '   '))
    expect(spaces.exercises[0].note).toBeUndefined()
    expect(workoutSessionSchema.safeParse(spaces).success).toBe(true)
    expect(changeNote(squat, ' Slow down ').note).toBe('Slow down')
  })
})
