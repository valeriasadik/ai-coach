// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../test/demo-plan'
import { renderApp } from '../../test/render-app'
import { InMemoryTrainingPlanRepository } from './data/in-memory-training-plan-repository'

function renderWithPlan(path: string) {
  return renderApp(path, { trainingPlan: new InMemoryTrainingPlanRepository(DEMO_PLAN) })
}

/** The list row of one exercise. */
async function exerciseRow(name: string): Promise<HTMLElement> {
  const heading = await screen.findByRole('heading', { name, level: 3 })
  return heading.closest('li')!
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
      'Day A2 exercisesBarbell squat · Dumbbell row',
      'Day B2 exercisesAssisted pull-up · High cable face pull',
    ])

    await userEvent.click(cards[1])
    expect(await screen.findByRole('heading', { name: 'Day B', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/workouts/day-b')
  })
})

describe('WorkoutPage', () => {
  it('shows the target and the last load of each exercise', async () => {
    renderWithPlan('/workouts/day-a')
    const squat = await exerciseRow('Barbell squat')
    expect(squat).toHaveTextContent('3 × 8 · tempo 1-2-0-1')
    expect(squat).toHaveTextContent('Last45 kg8, 8, 6 reps')
  })

  it('does not take the load of a different machine as the last one', async () => {
    renderWithPlan('/workouts/day-a')
    const row = await exerciseRow('Dumbbell row')
    expect(row).toHaveTextContent('2 × 12 per side')
    expect(row).toHaveTextContent('Last10 kg')
    expect(row).not.toHaveTextContent('22 kg')
  })

  it('says that a load is assistance, and that an exercise was never done', async () => {
    renderWithPlan('/workouts/day-b')
    expect(await exerciseRow('Assisted pull-up')).toHaveTextContent('Last assistance40 kg')
    expect(await exerciseRow('High cable face pull')).toHaveTextContent('Not done yet')
  })

  it('links to the demo in a new tab, only when there is one (criterion 11)', async () => {
    renderWithPlan('/workouts/day-a')
    const demo = within(await exerciseRow('Barbell squat')).getByRole('link', {
      name: 'Watch demo of Barbell squat, opens in a new tab',
    })
    expect(demo).toHaveAttribute('href', 'https://example.com/squat')
    expect(demo).toHaveAttribute('target', '_blank')
    expect(demo).toHaveAttribute('rel', 'noreferrer')
    expect(within(await exerciseRow('Dumbbell row')).queryByRole('link')).not.toBeInTheDocument()
  })

  it('warns that old loads are a reference, not a target', async () => {
    renderWithPlan('/workouts/day-a')
    expect(await screen.findByRole('status')).toHaveTextContent('a reference, not as a target')
  })

  it('says so when the workout is not in the plan', async () => {
    renderWithPlan('/workouts/leg-day')
    expect(await screen.findByText('Workout not found')).toBeInTheDocument()
  })
})
