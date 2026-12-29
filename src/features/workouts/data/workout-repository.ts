import type { DatedRecordRepository } from '../../../shared/storage/dated-records'
import type { WorkoutSession } from '../domain/workout-session'

/** One logged workout per date. Same contract as every other dated record. */
export type WorkoutRepository = DatedRecordRepository<WorkoutSession>
