// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CheckResult, CheckStatus, RepChecks } from '../domain/checks'
import { RepChecksPanel } from './RepChecksPanel'

function rep(...statuses: CheckStatus[]): RepChecks {
  const count = (wanted: CheckStatus) => statuses.filter((status) => status === wanted).length
  return {
    rep: 1,
    checks: statuses.map((status, i): CheckResult => ({
      id: String(i),
      label: `Check ${i}`,
      target: 'x',
      status,
      value: null,
      raw: null,
    })),
    met: count('met'),
    judged: count('met') + count('not-met'),
    borderline: count('borderline'),
  }
}

describe('RepChecksPanel', () => {
  it('leaves borderline and not measured out of the count, and says how many there are', () => {
    render(
      <RepChecksPanel reps={[rep('met', 'not-met', 'borderline', 'not-measured')]} results={[]} />,
    )
    expect(screen.getByText('1 of 2 met')).toBeTruthy()
    expect(screen.getByText('1 borderline · 1 not measured')).toBeTruthy()
    expect(screen.getByText('Borderline')).toBeTruthy()
  })

  it('does not say "not measured" when all that was measured is borderline', () => {
    render(<RepChecksPanel reps={[rep('borderline')]} results={[]} />)
    expect(screen.getByText('1 borderline')).toBeTruthy()
    expect(screen.queryByText('Not measured')).toBeNull()
  })

  it('says so when nothing was measured', () => {
    render(<RepChecksPanel reps={[rep('not-measured')]} results={[]} />)
    expect(screen.getAllByText('Not measured')).toHaveLength(2)
  })
})
