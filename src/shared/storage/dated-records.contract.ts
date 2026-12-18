import { describe, expect, it } from 'vitest'
import type { IsoDate } from '../dates/iso-date'
import type { DatedRecord, DatedRecordRepository } from './dated-records'

/**
 * Behaviour every `DatedRecordRepository` must have. Each implementation and
 * each feature runs this suite, so swapping one for another (localStorage now,
 * a backend in M4) cannot change what the rest of the app sees.
 *
 * `record(date, n)` builds a valid record for the feature; different `n` give
 * different contents.
 */
export function describeDatedRecordContract<T extends DatedRecord>(
  name: string,
  create: () => DatedRecordRepository<T>,
  record: (date: IsoDate, n: number) => T,
): void {
  describe(`${name} (dated record contract)`, () => {
    it('starts empty', async () => {
      expect(await create().list()).toEqual([])
    })

    it('lists saved records oldest first', async () => {
      const repository = create()
      await repository.save(record('2026-12-16', 2))
      await repository.save(record('2026-12-14', 1))
      expect(await repository.list()).toEqual([record('2026-12-14', 1), record('2026-12-16', 2)])
    })

    it('replaces a record saved on an existing date', async () => {
      const repository = create()
      await repository.save(record('2026-12-14', 1))
      await repository.save(record('2026-12-14', 2))
      expect(await repository.list()).toEqual([record('2026-12-14', 2)])
    })

    it('updates a record and moves it to a new date in one step', async () => {
      const repository = create()
      await repository.save(record('2026-12-14', 1))
      await repository.update('2026-12-14', record('2026-12-15', 2))
      expect(await repository.list()).toEqual([record('2026-12-15', 2)])
    })

    it('replaces the record already on the date an update moves to', async () => {
      const repository = create()
      await repository.save(record('2026-12-14', 1))
      await repository.save(record('2026-12-15', 2))
      await repository.update('2026-12-14', record('2026-12-15', 3))
      expect(await repository.list()).toEqual([record('2026-12-15', 3)])
    })

    it('removes a record', async () => {
      const repository = create()
      await repository.save(record('2026-12-14', 1))
      await repository.save(record('2026-12-15', 2))
      await repository.remove('2026-12-14')
      expect(await repository.list()).toEqual([record('2026-12-15', 2)])
    })

    it('does not let callers change stored records through returned or saved objects', async () => {
      const repository = create()
      const saved = record('2026-12-14', 1)
      await repository.save(saved)
      const [listed] = await repository.list()
      Object.assign(listed, record('2026-12-14', 9))
      Object.assign(saved, record('2026-12-14', 8))
      expect(await repository.list()).toEqual([record('2026-12-14', 1)])
    })
  })
}
