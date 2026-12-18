import { describe, expect, it } from 'vitest'
import type { WeighInRepository } from './weigh-in-repository'

/**
 * Behaviour every `WeighInRepository` must have. Each implementation runs
 * this suite, so swapping one for another (localStorage now, a backend in M4)
 * cannot change what the rest of the app sees.
 */
export function describeWeighInRepositoryContract(
  name: string,
  create: () => WeighInRepository,
): void {
  describe(`${name} (repository contract)`, () => {
    it('starts empty', async () => {
      expect(await create().list()).toEqual([])
    })

    it('lists saved entries oldest first', async () => {
      const repository = create()
      await repository.save({ date: '2026-12-16', weightKg: 79 })
      await repository.save({ date: '2026-12-14', weightKg: 80 })
      expect(await repository.list()).toEqual([
        { date: '2026-12-14', weightKg: 80 },
        { date: '2026-12-16', weightKg: 79 },
      ])
    })

    it('replaces an entry saved on an existing date (criterion 6)', async () => {
      const repository = create()
      await repository.save({ date: '2026-12-14', weightKg: 80 })
      await repository.save({ date: '2026-12-14', weightKg: 79.5 })
      expect(await repository.list()).toEqual([{ date: '2026-12-14', weightKg: 79.5 }])
    })

    it('updates an entry and moves it to a new date in one step', async () => {
      const repository = create()
      await repository.save({ date: '2026-12-14', weightKg: 80 })
      await repository.update('2026-12-14', { date: '2026-12-15', weightKg: 79 })
      expect(await repository.list()).toEqual([{ date: '2026-12-15', weightKg: 79 }])
    })

    it('replaces the entry already on the date an update moves to', async () => {
      const repository = create()
      await repository.save({ date: '2026-12-14', weightKg: 80 })
      await repository.save({ date: '2026-12-15', weightKg: 81 })
      await repository.update('2026-12-14', { date: '2026-12-15', weightKg: 79 })
      expect(await repository.list()).toEqual([{ date: '2026-12-15', weightKg: 79 }])
    })

    it('removes an entry', async () => {
      const repository = create()
      await repository.save({ date: '2026-12-14', weightKg: 80 })
      await repository.save({ date: '2026-12-15', weightKg: 79 })
      await repository.remove('2026-12-14')
      expect(await repository.list()).toEqual([{ date: '2026-12-15', weightKg: 79 }])
    })

    it('does not leak internal state through returned objects', async () => {
      const repository = create()
      await repository.save({ date: '2026-12-14', weightKg: 80 })
      const [first] = await repository.list()
      first.weightKg = 1
      expect(await repository.list()).toEqual([{ date: '2026-12-14', weightKg: 80 }])
    })
  })
}
