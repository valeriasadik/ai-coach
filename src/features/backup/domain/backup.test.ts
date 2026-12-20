import { describe, expect, it } from 'vitest'
import { backupFileName, countMerge, createBackup, decimalsOf, parseBackup } from './backup'

const TODAY = '2026-12-20'

function file(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    format: 'ai-coach-backup',
    version: 1,
    exportedAt: '2026-12-20T10:00:00.000Z',
    weighIns: [
      { date: '2026-09-04', weightKg: 79.75 },
      { date: '2026-09-03', weightKg: 80.3 },
    ],
    measurements: [{ date: '2026-09-08', values: { chest: 92, neck: 26 } }],
    ...overrides,
  })
}

describe('parseBackup', () => {
  it('accepts a valid file and sorts records by date', () => {
    const result = parseBackup(file(), TODAY)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.weighIns.map((w) => w.date)).toEqual(['2026-09-03', '2026-09-04'])
    expect(result.backup.measurements[0].values).toEqual({ chest: 92, neck: 26 })
  })

  it('rejects text that is not JSON', () => {
    expect(parseBackup('nope', TODAY)).toEqual({
      ok: false,
      problems: ['The file is not valid JSON.'],
    })
  })

  it('rejects another format', () => {
    const result = parseBackup(file({ format: 'other' }), TODAY)
    expect(result).toEqual({ ok: false, problems: ['"format" is not "ai-coach-backup".'] })
  })

  it('lists every bad record with where it is', () => {
    const result = parseBackup(
      file({
        weighIns: [
          { date: '2026-09-03', weightKg: 8 },
          { date: '2026-02-30', weightKg: 80 },
          { date: '2026-12-21', weightKg: 80.123 },
          { date: '2026-09-03', weightKg: 80 },
        ],
        measurements: [
          { date: '2026-09-08', values: {} },
          { date: '2026-09-09', values: { chest: 92.25, ears: 3 } },
        ],
      }),
      TODAY,
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.problems).toEqual([
      'Weigh-in 1, weightKg must be 20–400 kg.',
      'Weigh-in 2, date is not a valid YYYY-MM-DD date.',
      'Weigh-in 3, date is in the future.',
      'Weigh-in 3, weightKg has more than 2 decimals.',
      'Measurement session 1, values has no measurements.',
      'Measurement session 2, values, chest has more than 1 decimal.',
      'Measurement session 2, values has an unknown field "ears".',
      'Weigh-in 4 repeats the date 2026-09-03.',
    ])
  })
})

describe('createBackup', () => {
  it('round-trips through parseBackup', () => {
    const backup = createBackup(
      [{ date: '2026-12-01', weightKg: 81 }],
      [{ date: '2026-12-04', values: { waistHigh: 79 } }],
      new Date('2026-12-20T10:00:00Z'),
    )
    expect(parseBackup(JSON.stringify(backup), TODAY)).toEqual({ ok: true, backup })
  })
})

describe('countMerge', () => {
  it('counts new, replaced and identical dates', () => {
    const existing = [
      { date: '2026-09-03', weightKg: 80.3 },
      { date: '2026-09-04', weightKg: 79 },
      { date: '2026-12-19', weightKg: 78 },
    ]
    const incoming = [
      { date: '2026-09-03', weightKg: 80.3 },
      { date: '2026-09-04', weightKg: 79.75 },
      { date: '2026-09-05', weightKg: 78.4 },
    ]
    expect(countMerge(existing, incoming)).toEqual({ added: 1, replaced: 1, unchanged: 1 })
  })

  it('treats the same values in another key order as identical', () => {
    const existing = [{ date: '2026-09-08', values: { neck: 26, chest: 92 } }]
    const incoming = [{ date: '2026-09-08', values: { chest: 92, neck: 26 } }]
    expect(countMerge(existing, incoming)).toEqual({ added: 0, replaced: 0, unchanged: 1 })
  })
})

describe('helpers', () => {
  it('counts typed decimals and names the file by day', () => {
    expect(decimalsOf(79.75)).toBe(2)
    expect(decimalsOf(80)).toBe(0)
    expect(backupFileName(TODAY)).toBe('ai-coach-backup-2026-12-20.json')
  })
})
