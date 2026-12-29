import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../../test/demo-plan'
import { itemsToLog, nextWorkout } from './schedule'
import type { WorkoutSession } from './workout-session'

const [dayA] = DEMO_PLAN.workouts

function workout(date: string, workoutId: string, reps?: number): WorkoutSession {
  return {
    date,
    workoutId,
    exercises: [{ exerciseId: 'deadlift', unit: 'kg', sets: [{ value: 60, reps }] }],
  }
}

describe('nextWorkout (criterion 8)', () => {
  it('is the first one when nothing is logged', () => {
    expect(nextWorkout(DEMO_PLAN, []).id).toBe('day-a')
  })

  it('follows the last one done, and starts again after the last of the plan', () => {
    const first = workout('2027-01-02', 'day-a', 8)
    const second = workout('2027-01-04', 'day-b', 8)
    expect(nextWorkout(DEMO_PLAN, [first]).id).toBe('day-b')
    expect(nextWorkout(DEMO_PLAN, [second, first]).id).toBe('day-a')
  })

  it('does not count a workout with nothing done, or one the plan does not have', () => {
    const done = workout('2027-01-02', 'day-a', 8)
    expect(nextWorkout(DEMO_PLAN, [done, workout('2027-01-04', 'day-b')]).id).toBe('day-b')
    expect(nextWorkout(DEMO_PLAN, [done, workout('2027-01-04', 'leg-day', 8)]).id).toBe('day-b')
  })
})

describe('itemsToLog', () => {
  it('keeps what was logged when the plan no longer has it', () => {
    const ids = (items: { exerciseId: string }[]) => items.map((item) => item.exerciseId)
    const session = workout('2027-01-02', 'day-a', 8)
    expect(ids(itemsToLog(dayA, session))).toEqual(['barbell-squat', 'dumbbell-row', 'deadlift'])
    expect(itemsToLog(null, session)).toEqual([{ exerciseId: 'deadlift', planned: null }])
    expect(ids(itemsToLog(dayA, null))).toEqual(['barbell-squat', 'dumbbell-row'])
  })
})
