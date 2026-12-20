// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../test/render-app'
import { InMemoryMeasurementRepository } from '../measurements/data/in-memory-measurement-repository'
import { InMemoryWeighInRepository } from '../weigh-ins/data/in-memory-weigh-in-repository'

function backupFile(content: unknown, name = 'backup.json'): File {
  return new File([JSON.stringify(content)], name, { type: 'application/json' })
}

const VALID = {
  format: 'ai-coach-backup',
  version: 1,
  exportedAt: '2026-12-18T09:00:00.000Z',
  weighIns: [
    { date: '2026-09-03', weightKg: 80.3 },
    { date: '2026-09-04', weightKg: 79.75 },
  ],
  measurements: [{ date: '2026-09-08', values: { chest: 92, waistHigh: 88 } }],
}

function renderPage() {
  const weighIns = new InMemoryWeighInRepository([{ date: '2026-09-04', weightKg: 79 }])
  const measurements = new InMemoryMeasurementRepository()
  renderApp('/data', { weighIns, measurements })
  return { weighIns, measurements, user: userEvent.setup() }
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
    expect(await weighIns.list()).toEqual([{ date: '2026-09-04', weightKg: 79 }])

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
      backupFile({ ...VALID, weighIns: [{ date: '2026-09-03', weightKg: 800 }] }, 'bad.json'),
    )

    expect(await screen.findByText('bad.json was not imported.')).toBeInTheDocument()
    expect(screen.getByText('Weigh-in 1, weightKg must be 20–400 kg.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Import preview' })).not.toBeInTheDocument()
    expect(await weighIns.list()).toHaveLength(1)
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
