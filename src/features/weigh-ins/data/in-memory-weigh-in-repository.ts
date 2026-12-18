import { InMemoryDatedRecordRepository } from '../../../shared/storage/dated-records'
import type { WeighIn } from '../domain/types'

export class InMemoryWeighInRepository extends InMemoryDatedRecordRepository<WeighIn> {}
