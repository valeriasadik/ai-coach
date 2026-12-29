// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../test/demo-plan'
import { renderApp } from '../../test/render-app'
// The chart loads Recharts, which is slow. Loaded here, before the clock of a test starts.
import './components/LoadChart'
import { InMemoryTrainingPlanRepository } from './data/in-memory-training-plan-repository'
import { InMemoryWorkoutRepository } from './data/in-memory-workout-repository'
import type { TrainingPlan } from './domain/training-plan'
import type { LoggedExercise } from './domain/workout-session'

function renderExercise(id: string, logged: LoggedExercise[] = [], plan: TrainingPlan = DEMO_PLAN) {
  const workouts = new InMemoryWorkoutRepository(
    logged.map((exercise, index) => ({
      date: `2027-01-0${index + 2}`,
      workoutId: 'day-a',
      exercises: [exercise],
    })),
  )
  return renderApp(`/workouts/exercises/${id}`, {
    workouts,
    trainingPlan: new InMemoryTrainingPlanRepository(plan),
  })
}

const rows = async () => {
  const table = await screen.findByRole('table', { name: 'Sessions' })
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)
}

describe('ExercisePage', () => {
  it('opens from the workout and goes back to it', async () => {
    const { router } = renderApp('/workouts/day-a', {
      trainingPlan: new InMemoryTrainingPlanRepository(DEMO_PLAN),
    })
    await userEvent.click(await screen.findByRole('link', { name: 'Barbell squat' }))
    expect(
      await screen.findByRole('heading', { name: 'Barbell squat', level: 1 }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/workouts/exercises/barbell-squat')
    expect(screen.getByRole('link', { name: 'Day A' })).toHaveAttribute('href', '/workouts/day-a')
    expect(screen.getByRole('link', { name: /Watch demo/ })).toHaveAttribute(
      'href',
      'https://example.com/squat',
    )
  })

  it('shows the last load, the change, the chart and every session', async () => {
    renderExercise('barbell-squat', [
      {
        exerciseId: 'barbell-squat',
        unit: 'kg',
        note: 'Slow',
        sets: [
          { value: 40, reps: 10 },
          { value: 50, reps: 6 },
          { value: 50, reps: 5 },
        ],
      },
    ])
    expect(await screen.findByText('Last load, 2 Jan 2027')).toBeInTheDocument()
    expect(screen.getByText('+10 kg since session 1')).toBeInTheDocument()
    expect(
      await screen.findByRole('img', { name: 'Chart of Barbell squat, load in kg per session' }),
    ).toBeInTheDocument()
    expect(await rows()).toEqual([
      '2 Jan 2027Also 40 kg × 10Slow50 kg6, 5',
      'session 345 kg8, 8, 6',
      'session 242.5 kg–',
      'session 140 kg–',
    ])
  })

  it('reads assistance the right way round (criterion 5)', async () => {
    renderExercise('assisted-pull-up')
    expect(await screen.findByText('10 kg less assistance since session 1')).toBeInTheDocument()
    expect(screen.getByText('Assistance in kg. Less is harder.')).toBeInTheDocument()
  })

  it('keeps plates and kg on separate charts (criterion 4)', async () => {
    const [dayA, dayB] = DEMO_PLAN.workouts
    const [pullUp, facePull] = dayB.exercises
    const earlier = [
      { number: 1, load: { value: 13, unit: 'plates' as const } },
      { number: 2, load: { value: 30, unit: 'kg' as const } },
    ]
    const plan = {
      ...DEMO_PLAN,
      workouts: [dayA, { ...dayB, exercises: [pullUp, { ...facePull, earlier }] }],
    }
    renderExercise('face-pull', [], plan)

    expect(await screen.findByText('Last load, session 2')).toBeInTheDocument()
    expect(screen.queryByText(/since/)).not.toBeInTheDocument()
    expect(screen.getByText('The chart needs at least two sessions in kg.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'plates' }))
    expect(screen.getByText('Last load, session 1')).toBeInTheDocument()
    expect(await rows()).toEqual(['session 230 kg–', 'session 113 plates–'])
  })

  it('names what every muscle does, so the figure can be read without seeing it (10)', async () => {
    renderExercise('barbell-squat')
    const front = await screen.findByRole('group', { name: 'Body, front' })
    const back = screen.getByRole('group', { name: 'Body, back' })
    const names = [front, back].flatMap((side) =>
      within(side)
        .getAllByRole('button')
        .map((muscle) => muscle.getAttribute('aria-label')),
    )
    expect(names).toHaveLength(16)
    expect(names).toContain('Quads, main muscle')
    expect(names).toContain('Lower back, helps')
    expect(names).toContain('Biceps, not trained here')

    const main = screen.getByRole('group', { name: 'Main muscles' })
    expect(
      within(main)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Quads', 'Glutes'])
  })

  it('lists the exercises that train a muscle, main ones first (criterion 9)', async () => {
    const { router } = renderExercise('assisted-pull-up')
    await userEvent.click(await screen.findByRole('button', { name: 'Upper back, helps' }))
    const list = screen.getByRole('heading', { name: 'Upper back', level: 3 }).parentElement!
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Dumbbell rowMain', 'High cable face pullMain', 'Assisted pull-up (this one)Helps'])

    await userEvent.click(within(list).getByRole('link', { name: 'Dumbbell row' }))
    expect(router.state.location.pathname).toBe('/workouts/exercises/dumbbell-row')
    expect(await screen.findByText(/Tap a muscle to see/)).toBeInTheDocument()
  })

  it('works with the keyboard (criterion 10)', async () => {
    renderExercise('barbell-squat')
    const calves = await screen.findByRole('button', { name: 'Calves, not trained here' })
    calves.focus()
    await userEvent.keyboard(' ')
    expect(calves).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('No exercise of your plan trains it.')).toBeInTheDocument()

    screen.getByRole('button', { name: 'Glutes, main muscle' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(calves).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('heading', { name: 'Glutes', level: 3 })).toBeInTheDocument()
  })

  it('says what to do when there are no sessions, and when the exercise does not exist', async () => {
    const { unmount } = renderExercise('face-pull')
    expect(await screen.findByText('No sessions yet')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Watch demo/ })).not.toBeInTheDocument()
    unmount()
    renderExercise('burpee')
    expect(await screen.findByText('Exercise not found')).toBeInTheDocument()
  })
})
