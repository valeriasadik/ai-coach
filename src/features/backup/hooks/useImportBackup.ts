import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRepositories } from '../../../app/repository-context'
import { MEASUREMENTS_QUERY_KEY } from '../../measurements/hooks/useMeasurements'
import { WEIGH_INS_QUERY_KEY } from '../../weigh-ins/hooks/useWeighIns'
import type { Backup } from '../domain/backup'

/**
 * Writes a parsed backup through the same repositories the forms use.
 * `save` replaces a record with the same date, which is the merge rule: the
 * file wins on a shared date, and dates only on the device stay.
 */
export function useImportBackup() {
  const { weighIns, measurements } = useRepositories()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (backup: Backup) => {
      for (const entry of backup.weighIns) await weighIns.save(entry)
      for (const session of backup.measurements) await measurements.save(session)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: WEIGH_INS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: MEASUREMENTS_QUERY_KEY }),
      ]),
  })
}
