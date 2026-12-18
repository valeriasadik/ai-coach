import { InMemoryWeighInRepository } from './in-memory-weigh-in-repository'
import { describeWeighInRepositoryContract } from './weigh-in-repository.contract'

describeWeighInRepositoryContract(
  'InMemoryWeighInRepository',
  () => new InMemoryWeighInRepository(),
)
