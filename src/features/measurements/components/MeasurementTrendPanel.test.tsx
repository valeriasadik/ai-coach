// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { MeasurementSession } from '../domain/types'
import { MeasurementTrendPanelWithState as MeasurementTrendPanel } from './MeasurementTrendPanel'

// jsdom cannot measure SVG; check what the chart is given.
vi.mock('./MeasurementChart', () => ({
  default: ({ series, label }: { series: unknown[]; label: string }) => (
    <div data-testid="chart">
      {label}: {series.length} values
    </div>
  ),
}))

const sessions: MeasurementSession[] = [
  { date: '2026-12-01', values: { waistHigh: 81, neck: 34 } },
  { date: '2026-12-15', values: { waistHigh: 80 } },
]

describe('MeasurementTrendPanel', () => {
  it('draws the upper waist by default', async () => {
    render(<MeasurementTrendPanel sessions={sessions} />)
    expect(screen.getByLabelText('Measurement')).toHaveValue('waistHigh')
    expect(await screen.findByTestId('chart')).toHaveTextContent('Upper waist: 2 values')
  })

  it('shows an empty state with fewer than two values (criterion 13)', async () => {
    render(<MeasurementTrendPanel sessions={sessions} />)
    await userEvent.selectOptions(screen.getByLabelText('Measurement'), 'Neck')
    expect(screen.getByText('Neck needs at least two sessions to draw a line.')).toBeInTheDocument()
    expect(screen.queryByTestId('chart')).not.toBeInTheDocument()
  })
})
