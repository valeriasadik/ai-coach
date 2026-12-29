import { z } from 'zod'
import type { KeyValueStorage } from '../../../shared/storage/json-storage'
import { VersionedDocument } from '../../../shared/storage/versioned-document'
import { trainingPlanSchema, type TrainingPlan } from '../domain/training-plan'
import type { TrainingPlanRepository } from './training-plan-repository'

export const TRAINING_PLAN_STORAGE_KEY = 'ai-coach.training-plan.v1'

export class LocalStorageTrainingPlanRepository implements TrainingPlanRepository {
  private readonly document: VersionedDocument<{ plan: TrainingPlan }>

  constructor(storage: KeyValueStorage, options: { onCorruptData?: () => void } = {}) {
    this.document = new VersionedDocument(storage, {
      key: TRAINING_PLAN_STORAGE_KEY,
      schema: z.object({ plan: trainingPlanSchema }),
      ...options,
    })
  }

  async load(): Promise<TrainingPlan | null> {
    return this.document.read()?.plan ?? null
  }

  async save(plan: TrainingPlan): Promise<void> {
    this.document.write({ plan })
  }
}
