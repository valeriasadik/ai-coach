// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { DataTable } from './DataTable'
import { Field } from './Field'
import { Meter } from './Meter'
import { Notice } from './Notice'
import { Segmented } from './Segmented'
import { Select } from './Select'
import { Sheet } from './Sheet'

describe('Button', () => {
  it('is a plain button by default, so it never submits a form by accident', () => {
    render(<Button>Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button')
  })

  it('calls onClick, and does not when disabled', async () => {
    const onClick = vi.fn()
    const { rerender } = render(<Button onClick={onClick}>Save</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()

    rerender(
      <Button onClick={onClick} disabled>
        Save
      </Button>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it.each([
    ['primary', 'bg-accent'],
    ['secondary', 'bg-surface'],
    ['danger', 'bg-danger'],
  ] as const)('uses the %s colour', (variant, expected) => {
    render(<Button variant={variant}>Go</Button>)
    expect(screen.getByRole('button')).toHaveClass(expected)
  })
})

describe('Field', () => {
  it('labels its input', () => {
    render(<Field label="Weight" />)
    expect(screen.getByLabelText('Weight')).toBeInstanceOf(HTMLInputElement)
  })

  it('shows its error and links it to the input', () => {
    render(<Field label="Weight" error="Enter your weight." />)
    const input = screen.getByLabelText('Weight')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Enter your weight.')
  })
})

describe('Field hint', () => {
  it('describes the input with its hint and its error', () => {
    render(<Field label="Neck" hint="Below the Adam's apple" error="Too short." />)
    expect(screen.getByLabelText('Neck')).toHaveAccessibleDescription(
      "Below the Adam's apple Too short.",
    )
  })
})

describe('Select', () => {
  it('is labelled and reports the chosen value', async () => {
    const onChange = vi.fn()
    render(
      <Select
        label="Measurement"
        value="hip"
        onChange={onChange}
        options={[
          { value: 'hip', label: 'Hip' },
          { value: 'neck', label: 'Neck' },
        ]}
      />,
    )
    await userEvent.selectOptions(screen.getByLabelText('Measurement'), 'Neck')
    expect(onChange).toHaveBeenCalledWith('neck')
  })
})

describe('Notice', () => {
  it('announces alerts and informs politely otherwise', () => {
    render(
      <>
        <Notice>Broken</Notice>
        <Notice variant="info">Heads up</Notice>
      </>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Broken')
    expect(screen.getByRole('status')).toHaveTextContent('Heads up')
  })
})

describe('Segmented', () => {
  function Range() {
    const [value, setValue] = useState<'4' | '12' | 'all'>('4')
    return (
      <Segmented
        label="Range"
        value={value}
        onChange={setValue}
        options={[
          { value: '4', label: '4 weeks' },
          { value: '12', label: '12 weeks' },
          { value: 'all', label: 'All' },
        ]}
      />
    )
  }

  it('marks the selected option and changes on click', async () => {
    render(<Range />)
    expect(screen.getByRole('button', { name: '4 weeks' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '4 weeks' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('can be changed with the keyboard', async () => {
    render(<Range />)
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: '12 weeks' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('DataTable', () => {
  it('renders a captioned table with a row per item', () => {
    render(
      <DataTable
        caption="Weigh-ins"
        columns={[
          { key: 'day', header: 'Day', render: (row: { day: string; kg: number }) => row.day },
          { key: 'kg', header: 'Weight', numeric: true, render: (row) => row.kg },
        ]}
        rows={[
          { day: 'Mon', kg: 80 },
          { day: 'Tue', kg: 79 },
        ]}
        getRowKey={(row) => row.day}
      />,
    )
    expect(screen.getByRole('table', { name: 'Weigh-ins' })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3)
  })
})

describe('Meter', () => {
  it('reports progress as a clamped percentage', () => {
    render(<Meter label="Analysing" value={1.4} />)
    expect(screen.getByRole('progressbar', { name: 'Analysing' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    )
  })
})

describe('ConfirmDialog', () => {
  function Harness({ onConfirm = vi.fn() }: { onConfirm?: () => void }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <Button onClick={() => setOpen(true)}>Delete entry</Button>
        <ConfirmDialog
          open={open}
          title="Delete this entry?"
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => {
            onConfirm()
            setOpen(false)
          }}
          onCancel={() => setOpen(false)}
        >
          This cannot be undone.
        </ConfirmDialog>
      </>
    )
  }

  it('is not rendered while closed', () => {
    render(<Harness />)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('opens with focus on Cancel, confirms, and returns focus', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    const trigger = screen.getByRole('button', { name: 'Delete entry' })
    await userEvent.click(trigger)

    const dialog = screen.getByRole('alertdialog', { name: 'Delete this entry?' })
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.')
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('cancels with Escape and keeps Tab inside', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete entry' }))

    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })
})

describe('Sheet', () => {
  function Harness() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <Button onClick={() => setOpen(true)}>Log</Button>
        <Sheet open={open} title="Log weight" onClose={() => setOpen(false)}>
          <Field label="Weight (kg)" />
          <Button>Save</Button>
        </Sheet>
      </>
    )
  }

  it('opens as a labelled dialog with focus on the first field', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Log' }))
    expect(screen.getByRole('dialog', { name: 'Log weight' })).toBeInTheDocument()
    expect(screen.getByLabelText('Weight (kg)')).toHaveFocus()
  })

  it('closes with Escape and with Close, returning focus', async () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Log' })
    await userEvent.click(trigger)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps Tab inside', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Log' }))
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })
})
