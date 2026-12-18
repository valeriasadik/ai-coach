// @vitest-environment jsdom
import { InMemoryMeasurementRepository } from '../../measurements/data/in-memory-measurement-repository'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { AppProviders } from '../../../app/AppProviders'
import { createQueryClient } from '../../../app/query-client'
import { InMemoryWeighInRepository } from '../data/in-memory-weigh-in-repository'
import type { WeighInRepository } from '../data/weigh-in-repository'
import { useRemoveWeighIn, useSaveWeighIn, useUpdateWeighIn, useWeighInsQuery } from './useWeighIns'

function setup(repository: WeighInRepository = new InMemoryWeighInRepository()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AppProviders
      repositories={{ weighIns: repository, measurements: new InMemoryMeasurementRepository() }}
      queryClient={createQueryClient()}
    >
      {children}
    </AppProviders>
  )
  return renderHook(
    () => ({
      query: useWeighInsQuery(),
      save: useSaveWeighIn(),
      update: useUpdateWeighIn(),
      remove: useRemoveWeighIn(),
    }),
    { wrapper },
  )
}

describe('weigh-in hooks', () => {
  it('loads the list', async () => {
    const { result } = setup(new InMemoryWeighInRepository([{ date: '2026-12-14', weightKg: 80 }]))
    await waitFor(() => expect(result.current.query.isSuccess).toBe(true))
    expect(result.current.query.data).toEqual([{ date: '2026-12-14', weightKg: 80 }])
  })

  it('refreshes the list after save, update and remove', async () => {
    const { result } = setup()
    await waitFor(() => expect(result.current.query.isSuccess).toBe(true))

    await act(() => result.current.save.mutateAsync({ date: '2026-12-14', weightKg: 80 }))
    await waitFor(() =>
      expect(result.current.query.data).toEqual([{ date: '2026-12-14', weightKg: 80 }]),
    )

    await act(() =>
      result.current.update.mutateAsync({
        previousDate: '2026-12-14',
        entry: { date: '2026-12-15', weightKg: 79 },
      }),
    )
    await waitFor(() =>
      expect(result.current.query.data).toEqual([{ date: '2026-12-15', weightKg: 79 }]),
    )

    await act(() => result.current.remove.mutateAsync('2026-12-15'))
    await waitFor(() => expect(result.current.query.data).toEqual([]))
  })

  it('surfaces storage errors', async () => {
    const failing = new InMemoryWeighInRepository()
    failing.save = () => Promise.reject(new Error('Could not save on this device.'))
    const { result } = setup(failing)

    await act(async () => {
      await result.current.save.mutateAsync({ date: '2026-12-14', weightKg: 80 }).catch(() => {})
    })
    await waitFor(() => expect(result.current.save.isError).toBe(true))
    expect(result.current.save.error?.message).toBe('Could not save on this device.')
  })
})
