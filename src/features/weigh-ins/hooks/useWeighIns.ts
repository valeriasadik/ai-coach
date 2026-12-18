import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '../../../app/repository-context'
import type { IsoDate } from '../../../shared/dates/iso-date'
import type { WeighIn } from '../domain/types'

export const WEIGH_INS_QUERY_KEY = ['weigh-ins'] as const

/** All weigh-ins, oldest first. Summaries are derived from this during render, never stored. */
export function useWeighInsQuery() {
  const { weighIns } = useRepositories()
  return useQuery({ queryKey: WEIGH_INS_QUERY_KEY, queryFn: () => weighIns.list() })
}

/** Every mutation refreshes the list, so the screen shows what storage now holds. */
function useInvalidateWeighIns() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: WEIGH_INS_QUERY_KEY })
}

export function useSaveWeighIn() {
  const { weighIns } = useRepositories()
  const invalidate = useInvalidateWeighIns()
  return useMutation({
    mutationFn: (entry: WeighIn) => weighIns.save(entry),
    onSuccess: invalidate,
  })
}

export function useUpdateWeighIn() {
  const { weighIns } = useRepositories()
  const invalidate = useInvalidateWeighIns()
  return useMutation({
    mutationFn: ({ previousDate, entry }: { previousDate: IsoDate; entry: WeighIn }) =>
      weighIns.update(previousDate, entry),
    onSuccess: invalidate,
  })
}

export function useRemoveWeighIn() {
  const { weighIns } = useRepositories()
  const invalidate = useInvalidateWeighIns()
  return useMutation({
    mutationFn: (date: IsoDate) => weighIns.remove(date),
    onSuccess: invalidate,
  })
}
