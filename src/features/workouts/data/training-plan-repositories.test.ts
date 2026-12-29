import { describe, expect, it, vi } from 'vitest'
import { createMemoryStorage } from '../../../shared/storage/json-storage'
import { DEMO_PLAN } from '../../../test/demo-plan'
import { InMemoryTrainingPlanRepository } from './in-memory-training-plan-repository'
import {
  LocalStorageTrainingPlanRepository,
  TRAINING_PLAN_STORAGE_KEY,
} from './local-storage-training-plan-repository'

describe.each([
  ['InMemoryTrainingPlanRepository', () => new InMemoryTrainingPlanRepository()],
  [
    'LocalStorageTrainingPlanRepository',
    () => new LocalStorageTrainingPlanRepository(createMemoryStorage()),
  ],
])('%s', (_name, create) => {
  it('has no plan at first', async () => {
    expect(await create().load()).toBeNull()
  })

  it('gives back the plan it saved, and replaces it whole', async () => {
    const repository = create()
    await repository.save(DEMO_PLAN)
    expect(await repository.load()).toEqual(DEMO_PLAN)

    const shorter = { warmUp: [], workouts: DEMO_PLAN.workouts.slice(1) }
    await repository.save(shorter)
    expect(await repository.load()).toEqual(shorter)
  })

  it('does not let a caller change what is stored', async () => {
    const repository = create()
    await repository.save(DEMO_PLAN)
    const loaded = await repository.load()
    loaded!.workouts[0].name = 'Changed'
    expect(await repository.load()).toEqual(DEMO_PLAN)
  })
})

describe('LocalStorageTrainingPlanRepository', () => {
  it('sets aside a plan it cannot read', async () => {
    const raw = JSON.stringify({ version: 1, plan: { warmUp: [], workouts: 'none' } })
    const storage = createMemoryStorage({ [TRAINING_PLAN_STORAGE_KEY]: raw })
    const onCorruptData = vi.fn()

    expect(
      await new LocalStorageTrainingPlanRepository(storage, { onCorruptData }).load(),
    ).toBeNull()
    expect(storage.snapshot()[`${TRAINING_PLAN_STORAGE_KEY}.corrupt`]).toBe(raw)
    expect(onCorruptData).toHaveBeenCalledOnce()
  })
})
