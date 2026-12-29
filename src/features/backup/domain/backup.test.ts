import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../../test/demo-plan'
import {
  backupFileName,
  countMerge,
  createBackup,
  decimalsOf,
  parseBackup,
  planChange,
} from './backup'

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

describe('parseBackup, training plan', () => {
  it('still reads version 1 files, which have no plan (criterion 1)', () => {
    const result = parseBackup(file({ version: 1 }), TODAY)
    expect(result.ok && result.backup.trainingPlan).toBeNull()
  })

  it('reads the plan of a version 2 file', () => {
    const result = parseBackup(file({ version: 2, trainingPlan: DEMO_PLAN }), TODAY)
    expect(result.ok && result.backup.trainingPlan).toEqual(DEMO_PLAN)
  })

  it('rejects a version it does not know', () => {
    expect(parseBackup(file({ version: 3 }), TODAY)).toEqual({
      ok: false,
      problems: ['"version" is not supported (expected 1 or 2).'],
    })
  })

  it('says where in the plan each problem is', () => {
    const [dayA, dayB] = DEMO_PLAN.workouts
    const [pullUp] = dayB.exercises
    const trainingPlan = {
      warmUp: [{ name: '' }],
      workouts: [
        dayA,
        {
          ...dayB,
          exercises: [
            pullUp,
            {
              ...pullUp,
              exerciseId: 'burpee',
              earlier: [{ number: 1, load: { value: 900, unit: 'kg' }, reps: [8, 101] }],
            },
          ],
        },
      ],
    }
    const result = parseBackup(file({ version: 2, trainingPlan }), TODAY)
    expect(result.ok ? [] : result.problems).toEqual([
      'Training plan, warm-up item 1, name is empty.',
      'Training plan, workout 2, exercise 2, exerciseId "burpee" is not in the exercise catalogue.',
      'Training plan, workout 2, exercise 2, earlier session 1, load, value must be 0–500.',
      'Training plan, workout 2, exercise 2, earlier session 1, set 2 must be a whole number, 0–100.',
    ])
  })
})

describe('planChange', () => {
  it('tells a new plan, the same plan and another one apart', () => {
    expect(planChange(null, DEMO_PLAN)).toBe('added')
    expect(planChange(DEMO_PLAN, structuredClone(DEMO_PLAN))).toBe('unchanged')
    expect(planChange(DEMO_PLAN, { ...DEMO_PLAN, warmUp: [] })).toBe('replaced')
  })
})

describe('createBackup', () => {
  it('round-trips through parseBackup', () => {
    const backup = createBackup(
      [{ date: '2026-12-01', weightKg: 81 }],
      [{ date: '2026-12-04', values: { waistHigh: 79 } }],
      DEMO_PLAN,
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
