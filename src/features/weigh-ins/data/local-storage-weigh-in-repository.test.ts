import { describe, expect, it } from 'vitest'
import { describeDatedRecordContract } from '../../../shared/storage/dated-records.contract'
import { createMemoryStorage } from '../../../shared/storage/json-storage'
import {
  LocalStorageWeighInRepository,
  WEIGH_INS_STORAGE_KEY,
} from './local-storage-weigh-in-repository'

describeDatedRecordContract(
  'LocalStorageWeighInRepository',
  () => new LocalStorageWeighInRepository(createMemoryStorage()),
  (date, n) => ({ date, weightKg: 79 + n }),
)

describe('LocalStorageWeighInRepository', () => {
  it('keeps entries across instances, as after a page reload (criterion 12)', async () => {
    const storage = createMemoryStorage()
    await new LocalStorageWeighInRepository(storage).save({ date: '2026-12-14', weightKg: 80 })
    expect(await new LocalStorageWeighInRepository(storage).list()).toEqual([
      { date: '2026-12-14', weightKg: 80 },
    ])
  })

  it('stores a versioned document under its own key', async () => {
    const storage = createMemoryStorage()
    await new LocalStorageWeighInRepository(storage).save({ date: '2026-12-14', weightKg: 80 })
    expect(JSON.parse(storage.snapshot()[WEIGH_INS_STORAGE_KEY])).toEqual({
      version: 1,
      entries: [{ date: '2026-12-14', weightKg: 80 }],
    })
  })

  it('sets aside a stored weight that is not a number', async () => {
    const raw = JSON.stringify({ version: 1, entries: [{ date: '2026-12-14', weightKg: '80' }] })
    const storage = createMemoryStorage({ [WEIGH_INS_STORAGE_KEY]: raw })
    expect(await new LocalStorageWeighInRepository(storage).list()).toEqual([])
  })
})
