// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_PLAN } from '../../test/demo-plan'
import { renderApp } from '../../test/render-app'
import { InMemoryTrainingPlanRepository } from './data/in-memory-training-plan-repository'
import { InMemoryWorkoutRepository } from './data/in-memory-workout-repository'
import type { WorkoutSession } from './domain/workout-session'

const TODAY = '2027-01-02'

function logged(date: string, workoutId = 'day-a'): WorkoutSession {
  return {
    date,
    workoutId,
    exercises: [{ exerciseId: 'barbell-squat', unit: 'kg', sets: [{ value: 47.5, reps: 8 }] }],
  }
}

function renderWorkout(id: string, workouts = new InMemoryWorkoutRepository()) {
  const trainingPlan = new InMemoryTrainingPlanRepository(DEMO_PLAN)
  renderApp(`/workouts/${id}`, { trainingPlan, workouts })
  return { workouts, user: userEvent.setup() }
}

/** The list row of one exercise. */
async function exerciseRow(name: string): Promise<HTMLElement> {
  const heading = await screen.findByRole('heading', { name, level: 3 })
  return heading.closest('li')!
}

const values = (pattern: RegExp) =>
  screen.getAllByRole<HTMLInputElement>('textbox', { name: pattern }).map((input) => input.value)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2027, 0, 2, 18, 0))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('WorkoutPage, what to do', () => {
  it('shows the target and the last load of each exercise', async () => {
    renderWorkout('day-a')
    const squat = await exerciseRow('Barbell squat')
    expect(squat).toHaveTextContent('3 × 8 · tempo 1-2-0-1')
    expect(squat).toHaveTextContent('Last45 kg8, 8, 6 reps')
  })

  it('does not take the load of a different machine as the last one', async () => {
    renderWorkout('day-a')
    const row = await exerciseRow('Dumbbell row')
    expect(row).toHaveTextContent('2 × 12 per side')
    expect(row).toHaveTextContent('Last10 kg')
    expect(row).not.toHaveTextContent('22 kg')
  })

  it('says that a load is assistance, and that an exercise was never done', async () => {
    renderWorkout('day-b')
    expect(await exerciseRow('Assisted pull-up')).toHaveTextContent('Last assistance40 kg')
    expect(await exerciseRow('High cable face pull')).toHaveTextContent('Not done yet')
  })

  it('links to the demo in a new tab, only when there is one (criterion 11)', async () => {
    renderWorkout('day-a')
    const demo = within(await exerciseRow('Barbell squat')).getByRole('link', {
      name: 'Watch demo of Barbell squat, opens in a new tab',
    })
    expect(demo).toHaveAttribute('href', 'https://example.com/squat')
    expect(demo).toHaveAttribute('target', '_blank')
    expect(demo).toHaveAttribute('rel', 'noreferrer')
    expect(
      within(await exerciseRow('Dumbbell row')).queryByRole('link', { name: /Watch demo/ }),
    ).not.toBeInTheDocument()
  })

  it('calls the loads a reference after a break, and not after a recent workout', async () => {
    renderWorkout('day-a')
    expect(await screen.findByText(/as a reference, not as a target/)).toBeInTheDocument()

    cleanup()
    renderWorkout('day-a', new InMemoryWorkoutRepository([logged('2026-12-26')]))
    expect(await exerciseRow('Barbell squat')).toHaveTextContent('Last47.5 kg8 reps')
    expect(screen.queryByText(/as a reference, not as a target/)).not.toBeInTheDocument()
  })

  it('says so when the workout is not in the plan', async () => {
    renderWorkout('leg-day')
    expect(await screen.findByText('Workout not found')).toBeInTheDocument()
  })
})

describe('WorkoutPage, logging', () => {
  it('opens with the last comparable load and no reps, and stores nothing yet (2, 3)', async () => {
    const { workouts } = renderWorkout('day-a')
    await exerciseRow('Barbell squat')
    expect(values(/Barbell squat, set \d, load/)).toEqual(['45', '45', '45'])
    expect(values(/Dumbbell row, set \d, load/)).toEqual(['10', '10'])
    expect(values(/Barbell squat, set \d, reps/)).toEqual(['', '', ''])
    expect(await workouts.list()).toEqual([])
  })

  it('saves every change, so leaving in the middle loses nothing (criterion 7)', async () => {
    const { workouts, user } = renderWorkout('day-a')
    await exerciseRow('Barbell squat')
    await user.click(screen.getByRole('textbox', { name: 'Barbell squat, set 1, load in kg' }))
    await user.keyboard('47,5')
    await user.type(screen.getByRole('textbox', { name: 'Barbell squat, set 1, reps' }), '8')

    await waitFor(async () =>
      expect(await workouts.list()).toEqual([
        {
          date: TODAY,
          workoutId: 'day-a',
          exercises: [
            {
              exerciseId: 'barbell-squat',
              unit: 'kg',
              sets: [{ value: 47.5, reps: 8 }, { value: 47.5 }, { value: 47.5 }],
            },
          ],
        },
      ]),
    )

    cleanup()
    renderWorkout('day-a', workouts)
    await exerciseRow('Barbell squat')
    expect(values(/Barbell squat, set \d, load/)).toEqual(['47.5', '47.5', '47.5'])
    expect(values(/Barbell squat, set \d, reps/)).toEqual(['8', '', ''])
    expect(values(/Dumbbell row, set \d, load/)).toEqual(['10', '10'])
  })

  it('explains a wrong number and does not save it', async () => {
    const { workouts, user } = renderWorkout('day-a')
    await exerciseRow('Barbell squat')
    const reps = screen.getByRole('textbox', { name: 'Barbell squat, set 1, reps' })
    await user.type(reps, '8.5')
    expect(reps).not.toBeInvalid()
    await user.tab()
    expect(reps).toBeInvalid()
    expect(reps).toHaveAccessibleDescription('Whole number, 0 to 100')
    expect((await workouts.list())[0].exercises[0].sets[0].reps).toBe(8)
  })

  it('adds and removes sets, and keeps the unit, the machine and the note', async () => {
    const { workouts, user } = renderWorkout('day-b')
    const row = within(await exerciseRow('High cable face pull'))
    await user.click(row.getByRole('button', { name: 'Add a set to High cable face pull' }))
    expect(values(/face pull, set \d, reps/)).toHaveLength(3)
    await user.click(row.getByRole('button', { name: /Remove the last set/ }))
    await user.click(row.getByRole('button', { name: /Remove the last set/ }))
    expect(row.queryByRole('button', { name: /Remove the last set/ })).not.toBeInTheDocument()

    await user.click(row.getByText('Unit, machine and note'))
    await user.selectOptions(row.getByLabelText('Unit'), 'plates')
    await user.click(row.getByLabelText('Different machine today'))
    await user.type(row.getByLabelText('Note'), 'Blue rope ')
    await user.type(row.getByRole('textbox', { name: /set 1, load in plates/ }), '4')
    await user.type(row.getByRole('textbox', { name: /set 1, extra kg/ }), '2.3')

    await waitFor(async () =>
      expect((await workouts.list())[0].exercises).toEqual([
        {
          exerciseId: 'face-pull',
          unit: 'plates',
          differentSetup: true,
          note: 'Blue rope',
          sets: [{ value: 4, extraKg: 2.3 }],
        },
      ]),
    )
  })

  it('keeps one workout per day: a second one is only to read', async () => {
    const workouts = new InMemoryWorkoutRepository([logged(TODAY)])
    renderWorkout('day-b', workouts)
    expect(await screen.findByText(/Today already has Day A/)).toBeInTheDocument()
    expect(await exerciseRow('Assisted pull-up')).toHaveTextContent('Last assistance40 kg')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('says so when a change could not be saved', async () => {
    const workouts = new InMemoryWorkoutRepository()
    vi.spyOn(workouts, 'save').mockRejectedValue(new Error('Storage is full.'))
    const { user } = renderWorkout('day-a', workouts)
    await exerciseRow('Barbell squat')
    await user.type(screen.getByRole('textbox', { name: 'Barbell squat, set 1, reps' }), '8')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The last change was not saved: Storage is full.',
    )
  })
})
