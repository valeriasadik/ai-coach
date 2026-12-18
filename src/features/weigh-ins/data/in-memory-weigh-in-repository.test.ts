import { describeDatedRecordContract } from '../../../shared/storage/dated-records.contract'
import { InMemoryWeighInRepository } from './in-memory-weigh-in-repository'

describeDatedRecordContract(
  'InMemoryWeighInRepository',
  () => new InMemoryWeighInRepository(),
  (date, n) => ({ date, weightKg: 79 + n }),
)
