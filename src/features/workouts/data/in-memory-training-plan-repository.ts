import type { TrainingPlan } from '../domain/training-plan'
import type { TrainingPlanRepository } from './training-plan-repository'

export class InMemoryTrainingPlanRepository implements TrainingPlanRepository {
  private plan: TrainingPlan | null

  constructor(initial: TrainingPlan | null = null) {
    this.plan = structuredClone(initial)
  }

  async load(): Promise<TrainingPlan | null> {
    return structuredClone(this.plan)
  }

  async save(plan: TrainingPlan): Promise<void> {
    this.plan = structuredClone(plan)
  }
}
