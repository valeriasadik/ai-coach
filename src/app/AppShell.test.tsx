// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { InMemoryTrainingPlanRepository } from '../features/workouts/data/in-memory-training-plan-repository'
import { DEMO_PLAN } from '../test/demo-plan'
import { renderApp } from '../test/render-app'
import { AppShell } from './AppShell'
import { createInMemoryRepositories } from './in-memory-repositories'
import { RepositoryContext } from './repository-context'

describe('app shell', () => {
  it('redirects the home page to weigh-ins', async () => {
    const { router } = renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Weight', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/weigh-ins')
  })

  it('marks the current section in the navigation', async () => {
    renderApp('/weigh-ins')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Weigh-ins' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Measures' })).toHaveAttribute('href', '/measurements')
    expect(screen.getByRole('link', { name: 'Workouts' })).toHaveAttribute('href', '/workouts')
    expect(screen.getByRole('link', { name: 'Coach' })).toHaveAttribute('href', '/coach')
  })

  it('opens a page at its top, and a workout where it was left', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockReturnValue()
    const { router } = renderApp('/workouts/day-a', {
      trainingPlan: new InMemoryTrainingPlanRepository(DEMO_PLAN),
    })
    const exercise = await screen.findByRole('link', { name: 'Dumbbell row' })
    vi.stubGlobal('scrollY', 640)
    await userEvent.click(exercise)
    await screen.findByRole('heading', { name: 'Dumbbell row', level: 1 })
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0)

    await userEvent.click(screen.getByRole('link', { name: 'Day A' }))
    expect(router.state.location.pathname).toBe('/workouts/day-a')
    expect(scrollTo).toHaveBeenLastCalledWith(0, 640)
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('sends unknown paths to weigh-ins', async () => {
    const { router } = renderApp('/nope')
    await screen.findByRole('heading', { name: 'Weight', level: 1 })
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
      <RepositoryContext.Provider value={{ repositories: createInMemoryRepositories(), storage }}>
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
