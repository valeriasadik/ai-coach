// @vitest-environment jsdom
import { InMemoryMeasurementRepository } from '../../measurements/data/in-memory-measurement-repository'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppProviders } from '../../../app/AppProviders'
import { createQueryClient } from '../../../app/query-client'
import { InMemoryWeighInRepository } from '../data/in-memory-weigh-in-repository'
import type { WeighIn } from '../domain/types'
import { WeighInForm } from './WeighInForm'

const TODAY = '2026-12-18'

function setup({
  entries = [],
  editing = null,
  onDone = vi.fn(),
}: { entries?: WeighIn[]; editing?: WeighIn | null; onDone?: () => void } = {}) {
  const repository = new InMemoryWeighInRepository(entries)
  render(
    <AppProviders
      repositories={{ weighIns: repository, measurements: new InMemoryMeasurementRepository() }}
      queryClient={createQueryClient()}
    >
      <WeighInForm entries={entries} today={TODAY} editing={editing} onDone={onDone} />
    </AppProviders>,
  )
  return { repository, onDone, user: userEvent.setup() }
}

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  { date, weight }: { date?: string; weight: string },
) {
  if (date) {
    await user.clear(screen.getByLabelText('Date'))
    await user.type(screen.getByLabelText('Date'), date)
  }
  await user.clear(screen.getByLabelText('Weight (kg)'))
  await user.type(screen.getByLabelText('Weight (kg)'), weight)
}

describe('WeighInForm', () => {
  it('saves a new weigh-in for today and clears the weight', async () => {
    const { repository, user, onDone } = setup()
    expect(screen.getByLabelText('Date')).toHaveValue(TODAY)

    await fill(user, { weight: '79.5' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(async () =>
      expect(await repository.list()).toEqual([{ date: TODAY, weightKg: 79.5 }]),
    )
    expect(onDone).toHaveBeenCalledOnce()
    expect(screen.getByLabelText('Weight (kg)')).toHaveValue('')
  })

  it('accepts a comma as decimal separator (criterion 9)', async () => {
    const { repository, user } = setup()
    await fill(user, { weight: '79,5' })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(async () =>
      expect(await repository.list()).toEqual([{ date: TODAY, weightKg: 79.5 }]),
    )
  })

  it('blocks a weight out of range with a clear message (criterion 7)', async () => {
    const { repository, user } = setup()
    await fill(user, { weight: '400.1' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Enter a weight between 20 and 400 kg.')).toBeInTheDocument()
    expect(screen.getByLabelText('Weight (kg)')).toHaveAttribute('aria-invalid', 'true')
    expect(await repository.list()).toEqual([])
  })

  it('blocks a future date (criterion 10)', async () => {
    const { repository, user } = setup()
    await fill(user, { date: '2026-12-19', weight: '79' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('The date cannot be in the future.')).toBeInTheDocument()
    expect(await repository.list()).toEqual([])
  })

  it('asks before replacing an entry on the same date and keeps one entry (criterion 6)', async () => {
    const existing = [{ date: TODAY, weightKg: 79.0 }]
    const { repository, user } = setup({ entries: existing })
    await fill(user, { weight: '79.4' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const dialog = await screen.findByRole('alertdialog', { name: 'Save this weigh-in?' })
    expect(dialog).toHaveTextContent('There is already an entry for 18 Dec 2026 (79.0 kg).')
    await user.click(screen.getByRole('button', { name: 'Replace' }))

    await waitFor(async () =>
      expect(await repository.list()).toEqual([{ date: TODAY, weightKg: 79.4 }]),
    )
  })

  it('does not save when the confirmation is cancelled', async () => {
    const existing = [{ date: TODAY, weightKg: 79.0 }]
    const { repository, user } = setup({ entries: existing })
    await fill(user, { weight: '79.4' })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await user.click(await screen.findByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await repository.list()).toEqual(existing)
  })

  it('warns about a jump above 2 kg and still lets me save (criterion 8)', async () => {
    const { repository, user } = setup({ entries: [{ date: '2026-12-17', weightKg: 79.0 }] })
    await fill(user, { weight: '82.5' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'This is 3.5 kg more than on 17 Dec 2026 (79.0 kg).',
    )
    await user.click(screen.getByRole('button', { name: 'Save anyway' }))
    await waitFor(async () => expect(await repository.list()).toHaveLength(2))
  })

  it('lists both reasons in a single confirmation', async () => {
    const { user } = setup({
      entries: [
        { date: '2026-12-17', weightKg: 79.0 },
        { date: TODAY, weightKg: 79.2 },
      ],
    })
    await fill(user, { weight: '83' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('There is already an entry for 18 Dec 2026')
    expect(dialog).toHaveTextContent('This is 4.0 kg more than on 17 Dec 2026')
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
  })

  it('edits an entry, moving it to another date', async () => {
    const original = { date: '2026-12-16', weightKg: 79.0 }
    const { repository, user, onDone } = setup({ entries: [original], editing: original })
    expect(screen.getByLabelText('Weight (kg)')).toHaveValue('79')

    await fill(user, { date: '2026-12-15', weight: '79.2' })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(async () =>
      expect(await repository.list()).toEqual([{ date: '2026-12-15', weightKg: 79.2 }]),
    )
    expect(onDone).toHaveBeenCalled()
  })

  it('cancels editing', async () => {
    const original = { date: '2026-12-16', weightKg: 79.0 }
    const { user, onDone } = setup({ entries: [original], editing: original })
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('shows a storage error and keeps what was typed', async () => {
    const { repository, user } = setup()
    repository.save = () => Promise.reject(new Error('Could not save on this device.'))
    await fill(user, { weight: '79.5' })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save on this device.')
    expect(screen.getByLabelText('Weight (kg)')).toHaveValue('79.5')
  })
})
