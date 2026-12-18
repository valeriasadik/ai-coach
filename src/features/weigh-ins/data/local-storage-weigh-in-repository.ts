import { z } from 'zod'
import {
  LocalStorageDatedRecordRepository,
  type LocalStorageDatedRecordOptions,
} from '../../../shared/storage/dated-records'
import type { KeyValueStorage } from '../../../shared/storage/json-storage'
import type { WeighIn } from '../domain/types'

export const WEIGH_INS_STORAGE_KEY = 'ai-coach.weigh-ins.v1'

const weighInSchema = z.object({ date: z.string(), weightKg: z.number().finite() })

export class LocalStorageWeighInRepository extends LocalStorageDatedRecordRepository<WeighIn> {
  constructor(
    storage: KeyValueStorage,
    options: Pick<LocalStorageDatedRecordOptions<WeighIn>, 'onCorruptData'> = {},
  ) {
    super(storage, { key: WEIGH_INS_STORAGE_KEY, itemSchema: weighInSchema, ...options })
  }
}
