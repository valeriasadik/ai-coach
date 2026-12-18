// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { AppProviders } from '../../../app/AppProviders'
import { createQueryClient } from '../../../app/query-client'
import { InMemoryWeighInRepository } from '../../weigh-ins/data/in-memory-weigh-in-repository'
import { InMemoryMeasurementRepository } from '../data/in-memory-measurement-repository'
import {
  useMeasurementsQuery,
  useRemoveMeasurement,
  useSaveMeasurement,
  useUpdateMeasurement,
} from './useMeasurements'

describe('measurement hooks', () => {
  it('load, save, update and remove, refreshing the list each time', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <AppProviders
        repositories={{
          weighIns: new InMemoryWeighInRepository(),
          measurements: new InMemoryMeasurementRepository(),
        }}
        queryClient={createQueryClient()}
      >
        {children}
      </AppProviders>
    )
    const { result } = renderHook(
      () => ({
        query: useMeasurementsQuery(),
        save: useSaveMeasurement(),
        update: useUpdateMeasurement(),
        remove: useRemoveMeasurement(),
      }),
      { wrapper },
    )
    await waitFor(() => expect(result.current.query.data).toEqual([]))

    await act(() => result.current.save.mutateAsync({ date: '2026-12-14', values: { hip: 100 } }))
    await waitFor(() =>
      expect(result.current.query.data).toEqual([{ date: '2026-12-14', values: { hip: 100 } }]),
    )

    await act(() =>
      result.current.update.mutateAsync({
        previousDate: '2026-12-14',
        session: { date: '2026-12-15', values: { hip: 99 } },
      }),
    )
    await waitFor(() =>
      expect(result.current.query.data).toEqual([{ date: '2026-12-15', values: { hip: 99 } }]),
    )

    await act(() => result.current.remove.mutateAsync('2026-12-15'))
    await waitFor(() => expect(result.current.query.data).toEqual([]))
  })
})
