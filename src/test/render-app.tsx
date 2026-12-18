import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { AppProviders } from '../app/AppProviders'
import { createQueryClient } from '../app/query-client'
import type { Repositories } from '../app/repository-context'
import { routes } from '../app/routes'
import { InMemoryMeasurementRepository } from '../features/measurements/data/in-memory-measurement-repository'
import { InMemoryWeighInRepository } from '../features/weigh-ins/data/in-memory-weigh-in-repository'

/** Render the whole app at `path`, with in-memory repositories and a fresh query cache. */
export function renderApp(path: string, repositories: Partial<Repositories> = {}) {
  const resolved: Repositories = {
    weighIns: new InMemoryWeighInRepository(),
    measurements: new InMemoryMeasurementRepository(),
    ...repositories,
  }
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const result = render(
    <AppProviders repositories={resolved} queryClient={createQueryClient()}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { ...result, router, repositories: resolved }
}
