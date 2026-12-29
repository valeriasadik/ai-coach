// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../test/demo-plan'
import { renderApp } from '../../test/render-app'
import { InMemoryTrainingPlanRepository } from './data/in-memory-training-plan-repository'

function renderWithPlan(path: string) {
  return renderApp(path, { trainingPlan: new InMemoryTrainingPlanRepository(DEMO_PLAN) })
}

describe('WorkoutsPage', () => {
  it('says how to bring a plan in when there is none', async () => {
    renderApp('/workouts')
    expect(await screen.findByText('No training plan yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Import a file' })).toHaveAttribute('href', '/data')
  })

  it('lists the workouts in the order of the plan and opens one', async () => {
    const { router } = renderWithPlan('/workouts')
    const cards = await screen.findAllByRole('link', { name: /^Day/ })
    expect(cards.map((card) => card.textContent)).toEqual([
      'Day ANext2 exercisesBarbell squat · Dumbbell row',
      'Day B2 exercisesAssisted pull-up · High cable face pull',
    ])

    await userEvent.click(cards[1])
    expect(await screen.findByRole('heading', { name: 'Day B', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/workouts/day-b')
  })
})
