import { describe, expect, it } from 'vitest'
import { describeDatedRecordContract } from '../../../shared/storage/dated-records.contract'
import { createMemoryStorage } from '../../../shared/storage/json-storage'
import type { MeasurementSession } from '../domain/types'
import { InMemoryMeasurementRepository } from './in-memory-measurement-repository'
import {
  LocalStorageMeasurementRepository,
  MEASUREMENTS_STORAGE_KEY,
} from './local-storage-measurement-repository'

const session = (date: string, n: number): MeasurementSession => ({
  date,
  values: { waistHigh: 80 + n, arm: 30 },
})

describeDatedRecordContract(
  'InMemoryMeasurementRepository',
  () => new InMemoryMeasurementRepository(),
  session,
)
describeDatedRecordContract(
  'LocalStorageMeasurementRepository',
  () => new LocalStorageMeasurementRepository(createMemoryStorage()),
  session,
)

describe('LocalStorageMeasurementRepository', () => {
  it('keeps sessions across instances, as after a page reload (criterion 12)', async () => {
    const storage = createMemoryStorage()
    await new LocalStorageMeasurementRepository(storage).save(session('2026-12-14', 1))
    expect(await new LocalStorageMeasurementRepository(storage).list()).toEqual([
      session('2026-12-14', 1),
    ])
  })

  it('does not share storage with weigh-ins', async () => {
    const storage = createMemoryStorage()
    await new LocalStorageMeasurementRepository(storage).save(session('2026-12-14', 1))
    expect(Object.keys(storage.snapshot())).toEqual([MEASUREMENTS_STORAGE_KEY])
  })

  it('sets aside a session whose value is not a number', async () => {
    const raw = JSON.stringify({
      version: 1,
      entries: [{ date: '2026-12-14', values: { arm: '30' } }],
    })
    const storage = createMemoryStorage({ [MEASUREMENTS_STORAGE_KEY]: raw })
    expect(await new LocalStorageMeasurementRepository(storage).list()).toEqual([])
  })
})
