import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../../test/demo-plan'
import { exerciseById } from './exercises'
import { exercisesFor, roleOf } from './muscle-map'

describe('roleOf', () => {
  it('tells main, helping and not used apart', () => {
    const squat = exerciseById('barbell-squat')
    expect(roleOf('glutes', squat)).toBe('main')
    expect(roleOf('lower-back', squat)).toBe('helping')
    expect(roleOf('biceps', squat)).toBe('none')
  })
})

describe('exercisesFor (criterion 9)', () => {
  it('lists the exercises of the plan, main ones first', () => {
    expect(exercisesFor('upper-back', DEMO_PLAN)).toEqual([
      { exerciseId: 'dumbbell-row', role: 'main' },
      { exerciseId: 'face-pull', role: 'main' },
      { exerciseId: 'assisted-pull-up', role: 'helping' },
    ])
  })

  it('lists an exercise once even if two workouts have it', () => {
    const [dayA] = DEMO_PLAN.workouts
    const twice = { ...DEMO_PLAN, workouts: [dayA, { ...dayA, id: 'day-c' }] }
    expect(exercisesFor('quads', twice)).toEqual([{ exerciseId: 'barbell-squat', role: 'main' }])
  })

  it('is empty for a muscle nobody trains, and without a plan', () => {
    expect(exercisesFor('calves', DEMO_PLAN)).toEqual([])
    expect(exercisesFor('quads', null)).toEqual([])
  })
})
