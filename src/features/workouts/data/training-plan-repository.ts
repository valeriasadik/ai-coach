import type { TrainingPlan } from '../domain/training-plan'

/** The one training plan in use. Async for the same reason as the dated records: the backend. */
export interface TrainingPlanRepository {
  /** `null` until a plan is imported. */
  load(): Promise<TrainingPlan | null>
  /** Replaces the whole plan. */
  save(plan: TrainingPlan): Promise<void>
}
