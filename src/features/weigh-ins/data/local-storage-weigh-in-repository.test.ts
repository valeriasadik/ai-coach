import { describe, expect, it, vi } from 'vitest'
import { createMemoryStorage, type KeyValueStorage } from '../../../shared/storage/json-storage'
import {
  CORRUPT_SUFFIX,
  LocalStorageWeighInRepository,
  WEIGH_INS_STORAGE_KEY,
} from './local-storage-weigh-in-repository'
import { describeWeighInRepositoryContract } from './weigh-in-repository.contract'

describeWeighInRepositoryContract(
  'LocalStorageWeighInRepository',
  () => new LocalStorageWeighInRepository(createMemoryStorage()),
)

describe('LocalStorageWeighInRepository', () => {
  it('keeps entries across instances, as after a page reload (criterion 12)', async () => {
    const storage = createMemoryStorage()
    await new LocalStorageWeighInRepository(storage).save({ date: '2026-12-14', weightKg: 80 })
    expect(await new LocalStorageWeighInRepository(storage).list()).toEqual([
      { date: '2026-12-14', weightKg: 80 },
    ])
  })

  it('stores a versioned document', async () => {
    const storage = createMemoryStorage()
    await new LocalStorageWeighInRepository(storage).save({ date: '2026-12-14', weightKg: 80 })
    expect(JSON.parse(storage.snapshot()[WEIGH_INS_STORAGE_KEY])).toEqual({
      version: 1,
      entries: [{ date: '2026-12-14', weightKg: 80 }],
    })
  })

  it.each([
    ['not JSON', '{oops'],
    ['an unknown version', JSON.stringify({ version: 2, entries: [] })],
    [
      'an invalid entry',
      JSON.stringify({ version: 1, entries: [{ date: '14/12', weightKg: 80 }] }),
    ],
  ])('sets aside %s and starts empty', async (_label, raw) => {
    const storage = createMemoryStorage({ [WEIGH_INS_STORAGE_KEY]: raw })
    const onCorruptData = vi.fn()
    const repository = new LocalStorageWeighInRepository(storage, { onCorruptData })

    expect(await repository.list()).toEqual([])
    expect(storage.snapshot()[WEIGH_INS_STORAGE_KEY + CORRUPT_SUFFIX]).toBe(raw)
    expect(storage.snapshot()[WEIGH_INS_STORAGE_KEY]).toBeUndefined()
    expect(onCorruptData).toHaveBeenCalledOnce()
  })

  it('rejects with a readable error when the write fails', async () => {
    const full: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      },
      removeItem: () => {},
    }
    await expect(
      new LocalStorageWeighInRepository(full).save({ date: '2026-12-14', weightKg: 80 }),
    ).rejects.toThrow('Could not save on this device.')
  })
})
