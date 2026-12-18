import { describe, expect, it } from 'vitest'
import { seriesFor, summarizeProgress } from './progress'
import type { MeasurementSession } from './types'

const sessions: MeasurementSession[] = [
  { date: '2026-12-15', values: { waistHigh: 80, arm: 31 } },
  { date: '2026-12-01', values: { waistHigh: 81, arm: 30, neck: 34 } },
  { date: '2026-12-08', values: { waistHigh: 80.5 } },
]

function rowFor(type: string) {
  return summarizeProgress(sessions).find((row) => row.type === type)
}

describe('summarizeProgress', () => {
  it('returns one row per type in catalogue order', () => {
    expect(summarizeProgress([]).map((row) => row.type)).toEqual([
      'chest',
      'shoulders',
      'arm',
      'waistHigh',
      'waistLow',
      'hip',
      'glute',
      'thighHigh',
      'thighMid',
      'calf',
      'neck',
    ])
  })

  it('shows the latest value, change since previous and since start (criterion 1)', () => {
    expect(rowFor('waistHigh')).toEqual({
      type: 'waistHigh',
      latest: { date: '2026-12-15', valueCm: 80 },
      changeSincePrevious: -0.5,
      changeSinceStart: -1,
    })
  })

  it('compares with the previous session that has that type (criterion 2)', () => {
    expect(rowFor('arm')?.changeSincePrevious).toBe(1)
  })

  it('has no changes for a type measured once (criterion 3)', () => {
    expect(rowFor('neck')).toEqual({
      type: 'neck',
      latest: { date: '2026-12-01', valueCm: 34 },
      changeSincePrevious: null,
      changeSinceStart: null,
    })
  })

  it('has nothing for a type never measured (criterion 4)', () => {
    expect(rowFor('calf')).toEqual({
      type: 'calf',
      latest: null,
      changeSincePrevious: null,
      changeSinceStart: null,
    })
  })

  it('subtracts without floating point noise', () => {
    const noisy: MeasurementSession[] = [
      { date: '2026-12-01', values: { arm: 30.1 } },
      { date: '2026-12-15', values: { arm: 30.3 } },
    ]
    expect(summarizeProgress(noisy).find((row) => row.type === 'arm')?.changeSincePrevious).toBe(
      0.2,
    )
  })
})

describe('seriesFor', () => {
  it('lists the values of one type oldest first, skipping sessions without it', () => {
    expect(seriesFor(sessions, 'arm')).toEqual([
      { date: '2026-12-01', valueCm: 30 },
      { date: '2026-12-15', valueCm: 31 },
    ])
  })
})
