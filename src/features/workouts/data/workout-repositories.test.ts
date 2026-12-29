import { describe, expect, it } from 'vitest'
import { describeDatedRecordContract } from '../../../shared/storage/dated-records.contract'
import { createMemoryStorage } from '../../../shared/storage/json-storage'
import type { WorkoutSession } from '../domain/workout-session'
import { InMemoryWorkoutRepository } from './in-memory-workout-repository'
import {
  LocalStorageWorkoutRepository,
  WORKOUTS_STORAGE_KEY,
} from './local-storage-workout-repository'

const session = (date: string, n: number): WorkoutSession => ({
  date,
  workoutId: 'day-a',
  exercises: [{ exerciseId: 'barbell-squat', unit: 'kg', sets: [{ value: 40 + n, reps: 8 }] }],
})

describeDatedRecordContract(
  'InMemoryWorkoutRepository',
  () => new InMemoryWorkoutRepository(),
  session,
)
describeDatedRecordContract(
  'LocalStorageWorkoutRepository',
  () => new LocalStorageWorkoutRepository(createMemoryStorage()),
  session,
)

describe('LocalStorageWorkoutRepository', () => {
  it('keeps a half-finished workout across instances, as after a reload (criterion 7)', async () => {
    const storage = createMemoryStorage()
    const halfDone: WorkoutSession = {
      ...session('2027-01-02', 1),
      exercises: [{ exerciseId: 'face-pull', unit: 'plates', sets: [{ reps: 12 }, { value: 4 }] }],
    }
    await new LocalStorageWorkoutRepository(storage).save(halfDone)
    expect(await new LocalStorageWorkoutRepository(storage).list()).toEqual([halfDone])
    expect(Object.keys(storage.snapshot())).toEqual([WORKOUTS_STORAGE_KEY])
  })
})
