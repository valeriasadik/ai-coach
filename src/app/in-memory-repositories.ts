import { InMemoryMeasurementRepository } from '../features/measurements/data/in-memory-measurement-repository'
import { InMemoryWeighInRepository } from '../features/weigh-ins/data/in-memory-weigh-in-repository'
import { InMemoryTrainingPlanRepository } from '../features/workouts/data/in-memory-training-plan-repository'
import { InMemoryWorkoutRepository } from '../features/workouts/data/in-memory-workout-repository'
import type { Repositories } from './repository-context'

/**
 * Repositories that last as long as the page. The app uses them when the
 * browser has no storage; tests replace the ones they care about.
 */
export function createInMemoryRepositories(overrides: Partial<Repositories> = {}): Repositories {
  return {
    weighIns: new InMemoryWeighInRepository(),
    measurements: new InMemoryMeasurementRepository(),
    trainingPlan: new InMemoryTrainingPlanRepository(),
    workouts: new InMemoryWorkoutRepository(),
    ...overrides,
  }
}
