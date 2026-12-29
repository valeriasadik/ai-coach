import { InMemoryDatedRecordRepository } from '../../../shared/storage/dated-records'
import type { WorkoutSession } from '../domain/workout-session'

export class InMemoryWorkoutRepository extends InMemoryDatedRecordRepository<WorkoutSession> {}
