import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '../../../app/repository-context'
import { MEASUREMENTS_QUERY_KEY } from '../../measurements/hooks/useMeasurements'
import { WEIGH_INS_QUERY_KEY } from '../../weigh-ins/hooks/useWeighIns'
import { TRAINING_PLAN_QUERY_KEY } from '../../workouts/hooks/useTrainingPlan'
import { WORKOUT_SESSIONS_QUERY_KEY } from '../../workouts/hooks/useWorkoutSessions'
import type { Backup } from '../domain/backup'

/**
 * Writes a parsed backup through the same repositories the forms use.
 * `save` replaces a record with the same date, which is the merge rule: the
 * file wins on a shared date, and dates only on the device stay. The training
 * plan is replaced whole, and only if the file has one.
 */
export function useImportBackup() {
  const { weighIns, measurements, trainingPlan, workouts } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (backup: Backup) => {
      for (const entry of backup.weighIns) await weighIns.save(entry)
      for (const session of backup.measurements) await measurements.save(session)
      if (backup.trainingPlan) await trainingPlan.save(backup.trainingPlan)
      for (const session of backup.workouts) await workouts.save(session)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: WEIGH_INS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: MEASUREMENTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: TRAINING_PLAN_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: WORKOUT_SESSIONS_QUERY_KEY }),
      ]),
  })
}
