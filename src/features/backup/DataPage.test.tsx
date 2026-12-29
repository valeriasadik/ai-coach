// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_PLAN } from '../../test/demo-plan'
import { renderApp } from '../../test/render-app'
import { InMemoryMeasurementRepository } from '../measurements/data/in-memory-measurement-repository'
import { InMemoryWeighInRepository } from '../weigh-ins/data/in-memory-weigh-in-repository'
import type { TrainingPlan } from '../workouts/domain/training-plan'
import type { WorkoutSession } from '../workouts/domain/workout-session'
import { InMemoryWorkoutRepository } from '../workouts/data/in-memory-workout-repository'
import { InMemoryTrainingPlanRepository } from '../workouts/data/in-memory-training-plan-repository'

function backupFile(content: unknown, name = 'backup.json'): File {
  return new File([JSON.stringify(content)], name, { type: 'application/json' })
}

const VALID = {
  format: 'ai-coach-backup',
  version: 1,
  exportedAt: '2026-12-18T09:00:00.000Z',
  weighIns: [
    { date: '2026-10-01', weightKg: 70.4 },
    { date: '2026-10-02', weightKg: 70.15 },
  ],
  measurements: [{ date: '2026-10-05', values: { chest: 95, waistHigh: 76 } }],
}

function renderPage(plan: TrainingPlan | null = null) {
  const weighIns = new InMemoryWeighInRepository([{ date: '2026-10-02', weightKg: 70 }])
  const measurements = new InMemoryMeasurementRepository()
  const trainingPlan = new InMemoryTrainingPlanRepository(plan)
  const workouts = new InMemoryWorkoutRepository()
  renderApp('/data', { weighIns, measurements, trainingPlan, workouts })
  return { weighIns, measurements, trainingPlan, workouts, user: userEvent.setup() }
}

describe('DataPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 18, 9, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('previews an import and saves nothing until confirmed', async () => {
    const { weighIns, measurements, user } = renderPage()
    expect(await screen.findByText(/1 weigh-in and 0 measurement sessions/)).toBeInTheDocument()

    await user.upload(screen.getByLabelText('Choose a file'), backupFile(VALID))

    const preview = await screen.findByRole('region', { name: 'Import preview' })
    expect(within(preview).getByText('1 new · 1 replace · 0 unchanged')).toBeInTheDocument()
    expect(within(preview).getByText('1 new · 0 replace · 0 unchanged')).toBeInTheDocument()
    expect(await weighIns.list()).toEqual([{ date: '2026-10-02', weightKg: 70 }])

    await user.click(within(preview).getByRole('button', { name: 'Import' }))

    expect(
      await screen.findByText(/Imported 2 weigh-ins and 1 measurement session/),
    ).toBeInTheDocument()
    expect(await weighIns.list()).toEqual(VALID.weighIns)
    expect(await measurements.list()).toEqual(VALID.measurements)
    expect(
      screen.getByText(/2 weigh-ins and 1 measurement session on this device/),
    ).toBeInTheDocument()
  })

  it('lists the problems of an invalid file and imports nothing', async () => {
    const { weighIns, user } = renderPage()
    await screen.findByText(/1 weigh-in/)

    await user.upload(
      screen.getByLabelText('Choose a file'),
      backupFile({ ...VALID, weighIns: [{ date: '2026-10-01', weightKg: 800 }] }, 'bad.json'),
    )

    expect(await screen.findByText('bad.json was not imported.')).toBeInTheDocument()
    expect(screen.getByText('Weigh-in 1, weightKg must be 20–400 kg.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Import preview' })).not.toBeInTheDocument()
    expect(await weighIns.list()).toHaveLength(1)
  })

  it('previews a training plan and saves it only when confirmed (criterion 1)', async () => {
    const { trainingPlan, user } = renderPage()
    await screen.findByText(/1 weigh-in/)
    await user.upload(
      screen.getByLabelText('Choose a file'),
      backupFile({ ...VALID, version: 2, trainingPlan: DEMO_PLAN }),
    )

    const preview = await screen.findByRole('region', { name: 'Import preview' })
    expect(preview).toHaveTextContent('New · 2 workouts, 4 exercises, 7 earlier entries')
    expect(await trainingPlan.load()).toBeNull()

    await user.click(within(preview).getByRole('button', { name: 'Import' }))
    expect(await screen.findByText(/1 measurement session and a training plan on/)).toBeVisible()
    expect(await trainingPlan.load()).toEqual(DEMO_PLAN)
  })

  it('keeps the plan on the device when the file has none', async () => {
    const { trainingPlan, user } = renderPage(DEMO_PLAN)
    await screen.findByText(/and a training plan on this device/)
    await user.upload(screen.getByLabelText('Choose a file'), backupFile(VALID))

    const preview = await screen.findByRole('region', { name: 'Import preview' })
    expect(preview).not.toHaveTextContent('Training plan')
    await user.click(within(preview).getByRole('button', { name: 'Import' }))
    await screen.findByText(/Imported 2 weigh-ins/)
    expect(await trainingPlan.load()).toEqual(DEMO_PLAN)
  })

  it('warns that a different plan replaces the one here', async () => {
    const { user } = renderPage({ ...DEMO_PLAN, warmUp: [] })
    await screen.findByText(/training plan on this device/)
    await user.upload(
      screen.getByLabelText('Choose a file'),
      backupFile({ ...VALID, version: 2, weighIns: [], measurements: [], trainingPlan: DEMO_PLAN }),
    )
    const preview = await screen.findByRole('region', { name: 'Import preview' })
    expect(preview).toHaveTextContent('Replaces the plan on this device')
    expect(within(preview).getByRole('button', { name: 'Import' })).toBeEnabled()
  })

  it('brings logged workouts in, and says how many there are', async () => {
    const workout: WorkoutSession = {
      date: '2026-12-17',
      workoutId: 'day-a',
      exercises: [{ exerciseId: 'barbell-squat', unit: 'kg', sets: [{ value: 45, reps: 8 }] }],
    }
    const { workouts, user } = renderPage()
    await screen.findByText(/1 weigh-in/)
    await user.upload(
      screen.getByLabelText('Choose a file'),
      backupFile({ ...VALID, version: 2, workouts: [workout] }),
    )
    const preview = await screen.findByRole('region', { name: 'Import preview' })
    expect(preview).toHaveTextContent('Logged workouts1 new · 0 replace · 0 unchanged')

    await user.click(within(preview).getByRole('button', { name: 'Import' }))
    expect(await screen.findByText(/1 logged workout on this device/)).toBeVisible()
    expect(await workouts.list()).toEqual([workout])
  })

  it('cancels a preview', async () => {
    const { user } = renderPage()
    await screen.findByText(/1 weigh-in/)
    await user.upload(screen.getByLabelText('Choose a file'), backupFile(VALID))
    await user.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('region', { name: 'Import preview' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Choose a file')).toBeInTheDocument()
  })
})
