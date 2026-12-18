// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { summarizeWeeks } from '../domain/summary'
import type { WeighIn } from '../domain/types'
import { WeightChartPanel } from './WeightChartPanel'

// jsdom cannot measure SVG; the chart itself is checked in the browser. Here we
// check what it is given.
vi.mock('./WeightChart', () => ({
  default: ({ points }: { points: unknown[] }) => (
    <div data-testid="chart">{points.length} points</div>
  ),
}))

const TODAY = '2026-12-18'

function renderPanel(entries: WeighIn[]) {
  render(<WeightChartPanel weeks={summarizeWeeks(entries, TODAY)} />)
}

describe('WeightChartPanel', () => {
  it('shows an empty state instead of a line with fewer than 2 entries (criterion 11)', () => {
    renderPanel([{ date: '2026-12-15', weightKg: 79 }])
    expect(
      screen.getByText('Log at least two weigh-ins in this range to see a line.'),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('chart')).not.toBeInTheDocument()
  })

  it('draws the last 4 weeks by default and more when the range changes', async () => {
    renderPanel([
      { date: '2026-10-05', weightKg: 81 },
      { date: '2026-10-06', weightKg: 81 },
      { date: '2026-12-14', weightKg: 79 },
      { date: '2026-12-15', weightKg: 79 },
    ])
    // 4 weeks: two daily points plus one weekly average.
    expect(await screen.findByTestId('chart')).toHaveTextContent('3 points')

    await userEvent.click(screen.getByRole('button', { name: '12 weeks' }))
    expect(await screen.findByTestId('chart')).toHaveTextContent('6 points')
  })
})
