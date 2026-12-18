import { z } from 'zod'
import {
  LocalStorageDatedRecordRepository,
  type LocalStorageDatedRecordOptions,
} from '../../../shared/storage/dated-records'
import type { KeyValueStorage } from '../../../shared/storage/json-storage'
import { MEASUREMENT_TYPES, type MeasurementSession, type MeasurementType } from '../domain/types'

export const MEASUREMENTS_STORAGE_KEY = 'ai-coach.measurements.v1'

const valuesSchema = z.object(
  Object.fromEntries(
    MEASUREMENT_TYPES.map((type) => [type, z.number().finite().optional()]),
  ) as Record<MeasurementType, z.ZodOptional<z.ZodNumber>>,
)

const sessionSchema = z.object({ date: z.string(), values: valuesSchema })

export class LocalStorageMeasurementRepository extends LocalStorageDatedRecordRepository<MeasurementSession> {
  constructor(
    storage: KeyValueStorage,
    options: Pick<LocalStorageDatedRecordOptions<MeasurementSession>, 'onCorruptData'> = {},
  ) {
    super(storage, { key: MEASUREMENTS_STORAGE_KEY, itemSchema: sessionSchema, ...options })
  }
}
