// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { WeekSummary } from '../domain/types'
import { WeekCard } from './WeekCard'

const TODAY = '2026-12-18'

const fullWeek: WeekSummary = {
  weekStart: '2026-12-07',
  entries: [
    { date: '2026-12-07', weightKg: 80 },
    { date: '2026-12-09', weightKg: 79.4 },
    { date: '2026-12-11', weightKg: 79.6 },
  ],
  daysLogged: 3,
  averageKg: 79.666,
  changeKg: -0.6,
  isPartial: false,
}

function renderCard(summary: WeekSummary) {
  const onEdit = vi.fn()
  const onDelete = vi.fn()
  render(<WeekCard summary={summary} today={TODAY} onEdit={onEdit} onDelete={onDelete} />)
  return { onEdit, onDelete }
}

describe('WeekCard', () => {
  it('shows the week, days logged, average and change', () => {
    renderCard(fullWeek)
    const card = screen.getByRole('region', { name: 'Week of 7–13 Dec 2026' })
    expect(card).toHaveTextContent('3 of 7 days')
    expect(card).toHaveTextContent('79.7 kg')
    expect(card).toHaveTextContent('-0.6 kg vs last week')
    expect(card).not.toHaveTextContent('So far')
  })

  it('says when there is not enough data to compare', () => {
    renderCard({ ...fullWeek, changeKg: null })
    expect(screen.getByText('Not enough data to compare')).toBeInTheDocument()
  })

  it('keeps past weeks folded until asked', async () => {
    renderCard(fullWeek)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show days' }))
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hide days' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('shows gaps for days without an entry', async () => {
    renderCard(fullWeek)
    await userEvent.click(screen.getByRole('button', { name: 'Show days' }))
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows).toHaveLength(7)
    expect(within(rows[1]).getByText('No entry')).toBeInTheDocument()
  })

  it('labels the current week as so far and stops at today', () => {
    renderCard({
      ...fullWeek,
      weekStart: '2026-12-14',
      entries: [{ date: '2026-12-14', weightKg: 79 }],
      daysLogged: 1,
      averageKg: 79,
      changeKg: null,
      isPartial: true,
    })
    expect(screen.getByText('So far')).toBeInTheDocument()
    expect(screen.getAllByRole('row').slice(1)).toHaveLength(5)
  })

  it('shows "No entries" for an empty week', () => {
    renderCard({ ...fullWeek, entries: [], daysLogged: 0, averageKg: null, changeKg: null })
    expect(screen.getByText('No entries')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('asks to edit or delete a specific entry', async () => {
    const { onEdit, onDelete } = renderCard(fullWeek)
    await userEvent.click(screen.getByRole('button', { name: 'Show days' }))
    await userEvent.click(screen.getByRole('button', { name: 'Edit Wed 9 Dec' }))
    expect(onEdit).toHaveBeenCalledWith({ date: '2026-12-09', weightKg: 79.4 })
    await userEvent.click(screen.getByRole('button', { name: 'Delete Mon 7 Dec' }))
    expect(onDelete).toHaveBeenCalledWith({ date: '2026-12-07', weightKg: 80 })
  })
})
