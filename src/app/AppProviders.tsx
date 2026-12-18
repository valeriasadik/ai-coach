import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { InMemoryMeasurementRepository } from '../features/measurements/data/in-memory-measurement-repository'
import { LocalStorageMeasurementRepository } from '../features/measurements/data/local-storage-measurement-repository'
import { InMemoryWeighInRepository } from '../features/weigh-ins/data/in-memory-weigh-in-repository'
import { LocalStorageWeighInRepository } from '../features/weigh-ins/data/local-storage-weigh-in-repository'
import { getBrowserStorage } from '../shared/storage/json-storage'
import { createQueryClient } from './query-client'
import { RepositoryContext, type Repositories } from './repository-context'

type AppProvidersProps = {
  children: ReactNode
  /** Tests pass in-memory repositories; the app builds its own. */
  repositories?: Repositories
  queryClient?: QueryClient
}

export function AppProviders({ children, repositories, queryClient }: AppProvidersProps) {
  const [client] = useState(() => queryClient ?? createQueryClient())
  const [recoveredFromCorruptData, setRecoveredFromCorruptData] = useState(false)
  const [created] = useState(() =>
    repositories
      ? { repositories, persistent: true }
      : createBrowserRepositories(() => setRecoveredFromCorruptData(true)),
  )

  return (
    <QueryClientProvider client={client}>
      <RepositoryContext.Provider
        value={{
          repositories: created.repositories,
          storage: { persistent: created.persistent, recoveredFromCorruptData },
        }}
      >
        {children}
      </RepositoryContext.Provider>
    </QueryClientProvider>
  )
}

function createBrowserRepositories(onCorruptData: () => void): {
  repositories: Repositories
  persistent: boolean
} {
  const storage = getBrowserStorage()
  if (!storage) {
    return {
      repositories: {
        weighIns: new InMemoryWeighInRepository(),
        measurements: new InMemoryMeasurementRepository(),
      },
      persistent: false,
    }
  }
  return {
    repositories: {
      weighIns: new LocalStorageWeighInRepository(storage, { onCorruptData }),
      measurements: new LocalStorageMeasurementRepository(storage, { onCorruptData }),
    },
    persistent: true,
  }
}
