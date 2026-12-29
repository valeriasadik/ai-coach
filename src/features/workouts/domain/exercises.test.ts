import { describe, expect, it } from 'vitest'
import { exerciseById, EXERCISES, isExerciseId, type Exercise } from './exercises'

const all: [string, Exercise][] = Object.entries(EXERCISES)

describe('exercise catalogue', () => {
  it.each(all)('%s has a main muscle, and none counted twice', (_id, exercise) => {
    expect(exercise.primary.length).toBeGreaterThan(0)
    const muscles = [...exercise.primary, ...exercise.secondary]
    expect(new Set(muscles).size).toBe(muscles.length)
  })

  it('gives every exercise its own name', () => {
    expect(new Set(all.map(([, exercise]) => exercise.name)).size).toBe(all.length)
  })

  it('knows that the number on the assisted pull-up is help, not load', () => {
    const assisted = all.filter(([, exercise]) => exercise.loadMeaning === 'assistance')
    expect(assisted.map(([id]) => id)).toEqual(['assisted-pull-up'])
  })

  it('recognises its own ids only', () => {
    expect(isExerciseId('deadlift')).toBe(true)
    expect(isExerciseId('burpee')).toBe(false)
    // Every object has a "constructor"; that does not make it an exercise.
    expect(isExerciseId('constructor')).toBe(false)
    expect(exerciseById('deadlift').name).toBe('Deadlift')
  })
})
