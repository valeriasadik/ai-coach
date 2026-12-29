import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createMemoryStorage, type KeyValueStorage } from './json-storage'
import { InMemoryDatedRecordRepository, LocalStorageDatedRecordRepository } from './dated-records'
import { describeDatedRecordContract } from './dated-records.contract'
import { CORRUPT_SUFFIX } from './versioned-document'

type Note = { date: string; text: string }
const noteSchema = z.object({ date: z.string(), text: z.string() })
const KEY = 'test.notes.v1'
const note = (date: string, n: number): Note => ({ date, text: `note ${n}` })

describeDatedRecordContract(
  'InMemoryDatedRecordRepository',
  () => new InMemoryDatedRecordRepository<Note>(),
  note,
)
describeDatedRecordContract(
  'LocalStorageDatedRecordRepository',
  () =>
    new LocalStorageDatedRecordRepository(createMemoryStorage(), {
      key: KEY,
      itemSchema: noteSchema,
    }),
  note,
)

describe('LocalStorageDatedRecordRepository', () => {
  it('keeps records across instances, as after a page reload', async () => {
    const storage = createMemoryStorage()
    await new LocalStorageDatedRecordRepository(storage, { key: KEY, itemSchema: noteSchema }).save(
      note('2026-12-14', 1),
    )
    expect(
      await new LocalStorageDatedRecordRepository(storage, {
        key: KEY,
        itemSchema: noteSchema,
      }).list(),
    ).toEqual([note('2026-12-14', 1)])
  })

  it.each([
    ['not JSON', '{oops'],
    ['an unknown version', JSON.stringify({ version: 2, entries: [] })],
    ['an invalid record', JSON.stringify({ version: 1, entries: [{ date: '2026-12-14' }] })],
    ['an invalid date', JSON.stringify({ version: 1, entries: [{ date: '14/12', text: 'x' }] })],
  ])('sets aside %s and starts empty', async (_label, raw) => {
    const storage = createMemoryStorage({ [KEY]: raw })
    const onCorruptData = vi.fn()
    const repository = new LocalStorageDatedRecordRepository(storage, {
      key: KEY,
      itemSchema: noteSchema,
      onCorruptData,
    })

    expect(await repository.list()).toEqual([])
    expect(storage.snapshot()[KEY + CORRUPT_SUFFIX]).toBe(raw)
    expect(storage.snapshot()[KEY]).toBeUndefined()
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
      new LocalStorageDatedRecordRepository(full, { key: KEY, itemSchema: noteSchema }).save(
        note('2026-12-14', 1),
      ),
    ).rejects.toThrow('Could not save on this device.')
  })
})
