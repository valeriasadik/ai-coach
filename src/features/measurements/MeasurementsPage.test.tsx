// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../test/render-app'
// The page loads its chart on demand. Loading it here keeps that wait out of the tests' time limit.
import './components/MeasurementChart'
import { InMemoryMeasurementRepository } from './data/in-memory-measurement-repository'
import type { MeasurementSession } from './domain/types'

function renderPage(sessions: MeasurementSession[] = []) {
  const measurements = new InMemoryMeasurementRepository(sessions)
  renderApp('/measurements', { measurements })
  return { measurements, user: userEvent.setup() }
}

function progressRow(label: string) {
  const table = screen.getByRole('table', { name: 'Latest value and change for each measurement' })
  return within(table).getByRole('row', { name: new RegExp(`^${label}`) })
}

describe('MeasurementsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 18, 9, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('asks for the first session when there are none', async () => {
    renderPage()
    expect(await screen.findByText('No measurements yet')).toBeInTheDocument()
    expect(screen.getByText(/Take your first measurements/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('puts the upper waist change since start in the focus card', async () => {
    renderPage([
      { date: '2026-12-01', values: { waistHigh: 81 } },
      { date: '2026-12-15', values: { waistHigh: 78.5 } },
    ])
    expect(await screen.findByRole('region', { name: 'Upper waist progress' })).toHaveTextContent(
      'Upper waist · since start-2.5 cmNow 78.5 cm · 2 sessions',
    )
  })

  it('shows latest values and changes per measurement (criteria 1-4)', async () => {
    renderPage([
      { date: '2026-12-01', values: { waistHigh: 81, arm: 30, neck: 34 } },
      { date: '2026-12-08', values: { waistHigh: 80.5 } },
      { date: '2026-12-15', values: { waistHigh: 80, arm: 31 } },
    ])
    await screen.findByRole('heading', { name: 'All measurements, in cm' })

    expect(progressRow('Upper waist')).toHaveTextContent('80.0 cm-0.5 cm-1.0 cm')
    expect(progressRow('Arm')).toHaveTextContent('31.0 cm+1.0 cm+1.0 cm')
    expect(within(progressRow('Neck')).getAllByText('None')).toHaveLength(2)
    expect(within(progressRow('Calf')).getAllByText('None')).toHaveLength(3)
  })

  it('says when the next session is due (criterion 11)', async () => {
    renderPage([{ date: '2026-12-10', values: { hip: 100 } }])
    expect(await screen.findByText('Next session in 6 days')).toBeInTheDocument()
    expect(screen.getByText('Every 2 weeks · due 24 Dec 2026')).toBeInTheDocument()
  })

  it('says when measurements are overdue', async () => {
    renderPage([{ date: '2026-11-30', values: { hip: 100 } }])
    expect(await screen.findByText('Measurements are 4 days overdue')).toBeInTheDocument()
  })

  it('logs a session and updates progress and history', async () => {
    const { user } = renderPage()
    await screen.findByText('No measurements yet')
    await user.click(screen.getByRole('button', { name: 'Measure' }))
    await user.type(screen.getByLabelText('Hip (cm)'), '101')
    await user.click(screen.getByRole('button', { name: 'Save measurements' }))

    expect(await screen.findByRole('table', { name: 'Measurement sessions' })).toHaveTextContent(
      '18 Dec 2026',
    )
    expect(progressRow('Hip')).toHaveTextContent('101.0 cm')
    expect(screen.getByText('Next session in 14 days')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('edits a session from the history', async () => {
    const { user, measurements } = renderPage([{ date: '2026-12-15', values: { hip: 100 } }])
    await user.click(await screen.findByRole('button', { name: 'Edit 15 Dec 2026' }))
    expect(screen.getByRole('dialog', { name: 'Edit 15 Dec 2026' })).toBeInTheDocument()
    expect(screen.getByLabelText('Hip (cm)')).toHaveValue('100')

    await user.clear(screen.getByLabelText('Hip (cm)'))
    await user.type(screen.getByLabelText('Hip (cm)'), '99')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(async () =>
      expect(await measurements.list()).toEqual([{ date: '2026-12-15', values: { hip: 99 } }]),
    )
  })

  it('deletes a session after confirmation', async () => {
    const { user, measurements } = renderPage([
      { date: '2026-12-01', values: { hip: 101 } },
      { date: '2026-12-15', values: { hip: 100 } },
    ])
    await user.click(await screen.findByRole('button', { name: 'Delete 1 Dec 2026' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Delete this session?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(async () =>
      expect(await measurements.list()).toEqual([{ date: '2026-12-15', values: { hip: 100 } }]),
    )
  })
})
