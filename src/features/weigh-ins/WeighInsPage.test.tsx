// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../test/render-app'
// The page loads its chart on demand. Loading it here keeps that wait out of the tests' time limit.
import './components/WeightChart'
import { InMemoryWeighInRepository } from './data/in-memory-weigh-in-repository'
import type { WeighIn } from './domain/types'

function renderPage(entries: WeighIn[] = []) {
  const weighIns = new InMemoryWeighInRepository(entries)
  renderApp('/weigh-ins', { weighIns })
  return { weighIns, user: userEvent.setup() }
}

describe('WeighInsPage', () => {
  beforeEach(() => {
    // Only Date is faked: "today" is Friday 18 Dec 2026, timers stay real.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 18, 9, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the empty state with no entries (criterion 11)', async () => {
    renderPage()
    expect(await screen.findByText('No weigh-ins yet')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /Week of/ })).not.toBeInTheDocument()
  })

  it('lists weeks newest first, including empty ones', async () => {
    renderPage([
      { date: '2026-11-30', weightKg: 80 },
      { date: '2026-12-15', weightKg: 79 },
    ])
    const weeks = await screen.findAllByRole('region', { name: /Week of/ })
    expect(weeks.map((week) => week.getAttribute('aria-label'))).toEqual([
      'Week of 14–20 Dec 2026',
      'Week of 7–13 Dec 2026',
      'Week of 30 Nov – 6 Dec 2026',
    ])
    expect(weeks[1]).toHaveTextContent('No entries')
  })

  it('adds an entry and shows it in the current week', async () => {
    const { user } = renderPage()
    await screen.findByText('No weigh-ins yet')
    await user.click(screen.getByRole('button', { name: 'Log' }))
    const sheet = screen.getByRole('dialog', { name: 'Log weight' })
    expect(within(sheet).getByLabelText('Weight (kg)')).toHaveFocus()
    await user.type(within(sheet).getByLabelText('Weight (kg)'), '79.5')
    await user.click(within(sheet).getByRole('button', { name: 'Save' }))

    const week = await screen.findByRole('region', { name: 'Week of 14–20 Dec 2026' })
    expect(week).toHaveTextContent('79.5 kg')
    expect(week).toHaveTextContent('So far')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Latest weekly average' })).toHaveTextContent(
      'This week · average so far79.5 kg',
    )
  })

  it('edits an entry from the history', async () => {
    const { user, weighIns } = renderPage([{ date: '2026-12-15', weightKg: 79 }])
    await user.click(await screen.findByRole('button', { name: 'Edit Tue 15 Dec' }))

    expect(screen.getByRole('dialog', { name: 'Edit 15 Dec 2026' })).toBeInTheDocument()
    expect(screen.getByLabelText('Weight (kg)')).toHaveValue('79')
    await user.clear(screen.getByLabelText('Weight (kg)'))
    await user.type(screen.getByLabelText('Weight (kg)'), '78.8')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(async () =>
      expect(await weighIns.list()).toEqual([{ date: '2026-12-15', weightKg: 78.8 }]),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('deletes an entry after confirmation', async () => {
    const { user, weighIns } = renderPage([
      { date: '2026-12-14', weightKg: 80 },
      { date: '2026-12-15', weightKg: 79 },
    ])
    await user.click(await screen.findByRole('button', { name: 'Delete Mon 14 Dec' }))

    const dialog = screen.getByRole('alertdialog', { name: 'Delete this weigh-in?' })
    expect(dialog).toHaveTextContent('80.0 kg on 14 Dec 2026 will be removed.')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await waitFor(async () =>
      expect(await weighIns.list()).toEqual([{ date: '2026-12-15', weightKg: 79 }]),
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Delete Mon 14 Dec' })).not.toBeInTheDocument(),
    )
  })
})
