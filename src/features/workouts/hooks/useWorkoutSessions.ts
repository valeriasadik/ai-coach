import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '../../../app/repository-context'
import type { IsoDate } from '../../../shared/dates/iso-date'
import type { WorkoutSession } from '../domain/workout-session'

export const WORKOUT_SESSIONS_QUERY_KEY = ['workout-sessions'] as const

/** Every logged workout, oldest first. */
export function useWorkoutSessionsQuery() {
  const { workouts } = useRepositories()
  return useQuery({ queryKey: WORKOUT_SESSIONS_QUERY_KEY, queryFn: () => workouts.list() })
}

/**
 * Saves run one after the other: the log saves on every change, and an older
 * version must never land after a newer one.
 */
const SAVE_IN_ORDER = { id: 'workout-sessions' }

export function useSaveWorkoutSession() {
  const { workouts } = useRepositories()
  const queryClient = useQueryClient()
  return useMutation({
    scope: SAVE_IN_ORDER,
    mutationFn: (session: WorkoutSession) => workouts.save(session),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORKOUT_SESSIONS_QUERY_KEY }),
  })
}

export function useRemoveWorkoutSession() {
  const { workouts } = useRepositories()
  const queryClient = useQueryClient()
  return useMutation({
    scope: SAVE_IN_ORDER,
    mutationFn: (date: IsoDate) => workouts.remove(date),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORKOUT_SESSIONS_QUERY_KEY }),
  })
}
