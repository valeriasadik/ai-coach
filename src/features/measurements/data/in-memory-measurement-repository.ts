import { InMemoryDatedRecordRepository } from '../../../shared/storage/dated-records'
import type { MeasurementSession } from '../domain/types'

export class InMemoryMeasurementRepository extends InMemoryDatedRecordRepository<MeasurementSession> {}
