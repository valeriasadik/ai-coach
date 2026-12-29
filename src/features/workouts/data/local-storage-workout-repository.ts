import {
  LocalStorageDatedRecordRepository,
  type LocalStorageDatedRecordOptions,
} from '../../../shared/storage/dated-records'
import type { KeyValueStorage } from '../../../shared/storage/json-storage'
import { workoutSessionSchema, type WorkoutSession } from '../domain/workout-session'

export const WORKOUTS_STORAGE_KEY = 'ai-coach.workouts.v1'

export class LocalStorageWorkoutRepository extends LocalStorageDatedRecordRepository<WorkoutSession> {
  constructor(
    storage: KeyValueStorage,
    options: Pick<LocalStorageDatedRecordOptions<WorkoutSession>, 'onCorruptData'> = {},
  ) {
    super(storage, { key: WORKOUTS_STORAGE_KEY, itemSchema: workoutSessionSchema, ...options })
  }
}
