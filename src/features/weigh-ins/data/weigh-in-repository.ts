import type { DatedRecordRepository } from '../../../shared/storage/dated-records'
import type { WeighIn } from '../domain/types'

/** One weigh-in per date. Same contract as every other dated record. */
export type WeighInRepository = DatedRecordRepository<WeighIn>
