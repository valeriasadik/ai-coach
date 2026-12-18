import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '../../../app/repository-context'
import type { IsoDate } from '../../../shared/dates/iso-date'
import type { MeasurementSession } from '../domain/types'

export const MEASUREMENTS_QUERY_KEY = ['measurements'] as const

/** All sessions, oldest first. Progress is derived from this during render. */
export function useMeasurementsQuery() {
  const { measurements } = useRepositories()
  return useQuery({ queryKey: MEASUREMENTS_QUERY_KEY, queryFn: () => measurements.list() })
}

function useInvalidateMeasurements() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: MEASUREMENTS_QUERY_KEY })
}

export function useSaveMeasurement() {
  const { measurements } = useRepositories()
  const invalidate = useInvalidateMeasurements()
  return useMutation({
    mutationFn: (session: MeasurementSession) => measurements.save(session),
    onSuccess: invalidate,
  })
}

export function useUpdateMeasurement() {
  const { measurements } = useRepositories()
  const invalidate = useInvalidateMeasurements()
  return useMutation({
    mutationFn: ({
      previousDate,
      session,
    }: {
      previousDate: IsoDate
      session: MeasurementSession
    }) => measurements.update(previousDate, session),
    onSuccess: invalidate,
  })
}

export function useRemoveMeasurement() {
  const { measurements } = useRepositories()
  const invalidate = useInvalidateMeasurements()
  return useMutation({
    mutationFn: (date: IsoDate) => measurements.remove(date),
    onSuccess: invalidate,
  })
}
