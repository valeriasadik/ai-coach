import { useQuery } from '@tanstack/react-query'
import { useRepositories } from '../../../app/repository-context'

export const TRAINING_PLAN_QUERY_KEY = ['training-plan'] as const

/** The imported plan, or `null` when there is none yet. */
export function useTrainingPlanQuery() {
  const { trainingPlan } = useRepositories()
  return useQuery({ queryKey: TRAINING_PLAN_QUERY_KEY, queryFn: () => trainingPlan.load() })
}
