import type { DatedRecordRepository } from '../../../shared/storage/dated-records'
import type { MeasurementSession } from '../domain/types'

/** One measurement session per date. Same contract as every other dated record. */
export type MeasurementRepository = DatedRecordRepository<MeasurementSession>
