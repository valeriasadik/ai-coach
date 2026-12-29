// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_PLAN } from '../../test/demo-plan'
import { renderApp } from '../../test/render-app'
import { InMemoryTrainingPlanRepository } from './data/in-memory-training-plan-repository'
import { InMemoryWorkoutRepository } from './data/in-memory-workout-repository'
import type { WorkoutSession } from './domain/workout-session'

function workout(date: string, workoutId: string, value: number): WorkoutSession {
  return {
    date,
    workoutId,
    exercises: [{ exerciseId: 'barbell-squat', unit: 'kg', sets: [{ value, reps: 8 }] }],
  }
}

function renderAt(path: string, sessions: WorkoutSession[]) {
  const workouts = new InMemoryWorkoutRepository(sessions)
  const trainingPlan = new InMemoryTrainingPlanRepository(DEMO_PLAN)
  const { router } = renderApp(path, { workouts, trainingPlan })
  return { workouts, router, user: userEvent.setup() }
}

const cards = async () => {
  const links = await screen.findAllByRole('link', { name: /exercises/ })
  return links.map((link) => link.textContent.replace(/\d exercises.*/, ''))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2027, 0, 4, 18, 0))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('WorkoutsPage, what comes next (criterion 8)', () => {
  it('suggests the first workout, then the one after the last logged, then round again', async () => {
    renderAt('/workouts', [])
    await waitFor(async () => expect(await cards()).toEqual(['Day ANext', 'Day B']))
  })

  it('suggests the following one after a logged workout', async () => {
    renderAt('/workouts', [workout('2027-01-02', 'day-a', 45)])
    await waitFor(async () => expect(await cards()).toEqual(['Day A', 'Day BNext']))
  })

  it('marks the workout of today', async () => {
    renderAt('/workouts', [workout('2027-01-04', 'day-b', 45)])
    await waitFor(async () => expect(await cards()).toEqual(['Day ANext', 'Day BToday']))
  })
})

describe('LoggedWorkoutPage', () => {
  const SESSIONS = [workout('2027-01-02', 'day-a', 45), workout('2027-01-03', 'old-plan', 50)]

  it('opens from the history, newest first, and saves a correction on its own date', async () => {
    const { workouts, router, user } = renderAt('/workouts', SESSIONS)
    const table = await screen.findByRole('table', { name: 'Logged workouts' })
    expect(
      within(table)
        .getAllByRole('row')
        .map((row) => row.textContent),
    ).toEqual(['DateWorkoutSets', '3 Jan 2027old-plan1', '2 Jan 2027Day A1'])

    await user.click(within(table).getByRole('link', { name: '2 Jan 2027' }))
    expect(await screen.findByRole('heading', { name: 'Day A', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/workouts/sessions/2027-01-02')

    const reps = screen.getByRole('textbox', { name: 'Barbell squat, set 1, reps' })
    await user.clear(reps)
    await user.type(reps, '10')
    await waitFor(async () =>
      expect((await workouts.list())[0].exercises[0].sets).toEqual([{ value: 45, reps: 10 }]),
    )
    expect(await workouts.list()).toHaveLength(2)
  })

  it('shows what was logged with a workout the plan no longer has', async () => {
    renderAt('/workouts/sessions/2027-01-03', SESSIONS)
    expect(await screen.findByRole('heading', { name: 'old-plan', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Barbell squat, set 1, load in kg' })).toHaveValue(
      '50',
    )
  })

  it('deletes only after confirming, and goes back to the list', async () => {
    const { workouts, router, user } = renderAt('/workouts/sessions/2027-01-02', SESSIONS)
    await user.click(await screen.findByRole('button', { name: 'Delete this workout' }))
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent('Day A on 2 Jan 2027, with 1 set, will be removed.')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(await workouts.list()).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Delete this workout' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('heading', { name: 'Workouts', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/workouts')
    expect((await workouts.list()).map((session) => session.date)).toEqual(['2027-01-03'])
  })

  it('says so when nothing was logged that day', async () => {
    renderAt('/workouts/sessions/2027-01-01', SESSIONS)
    expect(await screen.findByText('Workout not found')).toBeInTheDocument()
  })
})
