import { createContext, useContext } from 'react'
import type { MeasurementRepository } from '../features/measurements/data/measurement-repository'
import type { WeighInRepository } from '../features/weigh-ins/data/weigh-in-repository'
import type { TrainingPlanRepository } from '../features/workouts/data/training-plan-repository'
import type { WorkoutRepository } from '../features/workouts/data/workout-repository'

export type Repositories = {
  weighIns: WeighInRepository
  measurements: MeasurementRepository
  trainingPlan: TrainingPlanRepository
  workouts: WorkoutRepository
}

export type StorageStatus = {
  /** False when the browser has no usable storage and data lives in memory only. */
  persistent: boolean
  /** True after stored data could not be read and was set aside. */
  recoveredFromCorruptData: boolean
}

export type RepositoryContextValue = {
  repositories: Repositories
  storage: StorageStatus
}

export const RepositoryContext = createContext<RepositoryContextValue | null>(null)

/**
 * The repositories for the current app. Hooks reach storage only through
 * this, never through `localStorage` directly, so tests and the future
 * backend can provide different implementations.
 */
export function useRepositories(): Repositories {
  return useRepositoryContext().repositories
}

export function useStorageStatus(): StorageStatus {
  return useRepositoryContext().storage
}

function useRepositoryContext(): RepositoryContextValue {
  const value = useContext(RepositoryContext)
  if (!value) throw new Error('useRepositories must be used inside <AppProviders>.')
  return value
}
