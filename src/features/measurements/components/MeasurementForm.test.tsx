// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppProviders } from '../../../app/AppProviders'
import { createQueryClient } from '../../../app/query-client'
import { InMemoryWeighInRepository } from '../../weigh-ins/data/in-memory-weigh-in-repository'
import { InMemoryMeasurementRepository } from '../data/in-memory-measurement-repository'
import type { MeasurementSession } from '../domain/types'
import { MeasurementForm } from './MeasurementForm'

const TODAY = '2026-12-18'

function setup({
  sessions = [],
  editing = null,
}: { sessions?: MeasurementSession[]; editing?: MeasurementSession | null } = {}) {
  const repository = new InMemoryMeasurementRepository(sessions)
  const onDone = vi.fn()
  render(
    <AppProviders
      repositories={{ weighIns: new InMemoryWeighInRepository(), measurements: repository }}
      queryClient={createQueryClient()}
    >
      <MeasurementForm sessions={sessions} today={TODAY} editing={editing} onDone={onDone} />
    </AppProviders>,
  )
  return { repository, onDone, user: userEvent.setup() }
}

describe('MeasurementForm', () => {
  it('shows every measurement with where to measure it', () => {
    setup()
    expect(screen.getAllByRole('textbox')).toHaveLength(11)
    expect(screen.getByLabelText('Upper waist (cm)')).toHaveAccessibleDescription(
      '3 cm above the navel',
    )
  })

  it('saves only what was filled in, accepting a comma (criterion 7)', async () => {
    const { repository, user, onDone } = setup()
    await user.type(screen.getByLabelText('Upper waist (cm)'), '80,5')
    await user.type(screen.getByLabelText('Hip (cm)'), '101')
    await user.click(screen.getByRole('button', { name: 'Save measurements' }))

    await waitFor(async () =>
      expect(await repository.list()).toEqual([
        { date: TODAY, values: { waistHigh: 80.5, hip: 101 } },
      ]),
    )
    expect(onDone).toHaveBeenCalledOnce()
    expect(screen.getByLabelText('Hip (cm)')).toHaveValue('')
  })

  it('blocks an empty form (criterion 5)', async () => {
    const { repository, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Save measurements' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Fill in at least one measurement.')
    expect(await repository.list()).toEqual([])
  })

  it('blocks a value out of range on its own field (criterion 6)', async () => {
    const { repository, user } = setup()
    await user.type(screen.getByLabelText('Neck (cm)'), '250.1')
    await user.click(screen.getByRole('button', { name: 'Save measurements' }))
    expect(await screen.findByText('Enter a value between 10 and 250 cm.')).toBeInTheDocument()
    expect(screen.getByLabelText('Neck (cm)')).toHaveAttribute('aria-invalid', 'true')
    expect(await repository.list()).toEqual([])
  })

  it('blocks a future date (criterion 8)', async () => {
    const { user } = setup()
    await user.clear(screen.getByLabelText('Date'))
    await user.type(screen.getByLabelText('Date'), '2026-12-19')
    await user.type(screen.getByLabelText('Hip (cm)'), '100')
    await user.click(screen.getByRole('button', { name: 'Save measurements' }))
    expect(await screen.findByText('The date cannot be in the future.')).toBeInTheDocument()
  })

  it('asks before replacing a session on the same date and keeps one (criterion 9)', async () => {
    const { repository, user } = setup({ sessions: [{ date: TODAY, values: { hip: 100 } }] })
    await user.type(screen.getByLabelText('Hip (cm)'), '101')
    await user.click(screen.getByRole('button', { name: 'Save measurements' }))

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'There are already measurements for 18 Dec 2026.',
    )
    await user.click(screen.getByRole('button', { name: 'Replace' }))
    await waitFor(async () =>
      expect(await repository.list()).toEqual([{ date: TODAY, values: { hip: 101 } }]),
    )
  })

  it('lists a jump above 4 cm and still lets me save (criterion 10)', async () => {
    const { repository, user } = setup({ sessions: [{ date: '2026-12-04', values: { neck: 34 } }] })
    await user.type(screen.getByLabelText('Neck (cm)'), '26')
    await user.click(screen.getByRole('button', { name: 'Save measurements' }))

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'Neck is 8.0 cm less than on 4 Dec 2026 (34.0 cm).',
    )
    await user.click(screen.getByRole('button', { name: 'Save anyway' }))
    await waitFor(async () => expect(await repository.list()).toHaveLength(2))
  })

  it('edits a session, keeping untouched values and moving its date', async () => {
    const original = { date: '2026-12-10', values: { hip: 100, neck: 34 } }
    const { repository, user } = setup({ sessions: [original], editing: original })
    expect(screen.getByLabelText('Neck (cm)')).toHaveValue('34')

    await user.clear(screen.getByLabelText('Date'))
    await user.type(screen.getByLabelText('Date'), '2026-12-11')
    await user.clear(screen.getByLabelText('Hip (cm)'))
    await user.type(screen.getByLabelText('Hip (cm)'), '99.5')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(async () =>
      expect(await repository.list()).toEqual([
        { date: '2026-12-11', values: { hip: 99.5, neck: 34 } },
      ]),
    )
  })
})
