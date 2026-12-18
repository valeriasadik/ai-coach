// @vitest-environment jsdom
import { InMemoryMeasurementRepository } from '../features/measurements/data/in-memory-measurement-repository'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { InMemoryWeighInRepository } from '../features/weigh-ins/data/in-memory-weigh-in-repository'
import { renderApp } from '../test/render-app'
import { AppShell } from './AppShell'
import { RepositoryContext } from './repository-context'

describe('app shell', () => {
  it('redirects the home page to weigh-ins', async () => {
    const { router } = renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Weigh-ins', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/weigh-ins')
  })

  it('marks the current section in the navigation', async () => {
    renderApp('/weigh-ins')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Weigh-ins' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Measures' })).toHaveAttribute('href', '/measurements')
    expect(screen.getByRole('link', { name: 'Coach' })).toHaveAttribute('href', '/coach')
  })

  it('sends unknown paths to weigh-ins', async () => {
    const { router } = renderApp('/nope')
    await screen.findByRole('heading', { name: 'Weigh-ins', level: 1 })
    expect(router.state.location.pathname).toBe('/weigh-ins')
  })

  it.each([
    [
      { persistent: false, recoveredFromCorruptData: false },
      'Your data will not be saved on this device.',
    ],
    [{ persistent: true, recoveredFromCorruptData: true }, 'Saved data could not be read'],
  ])('warns about storage problems', (storage, message) => {
    const router = createMemoryRouter([{ path: '/', element: <AppShell /> }])
    render(
      <RepositoryContext.Provider
        value={{
          repositories: {
            weighIns: new InMemoryWeighInRepository(),
            measurements: new InMemoryMeasurementRepository(),
          },
          storage,
        }}
      >
        <RouterProvider router={router} />
      </RepositoryContext.Provider>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent(message)
  })

  it('shows no storage warning when all is well', () => {
    renderApp('/weigh-ins')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
