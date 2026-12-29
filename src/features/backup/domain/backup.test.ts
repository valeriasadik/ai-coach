import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../../test/demo-plan'
import type { WorkoutSession } from '../../workouts/domain/workout-session'
import {
  backupFileName,
  countMerge,
  createBackup,
  decimalsOf,
  parseBackup,
  planChange,
} from './backup'

const TODAY = '2026-12-20'

const WORKOUT: WorkoutSession = {
  date: '2026-12-19',
  workoutId: 'day-a',
  exercises: [{ exerciseId: 'barbell-squat', unit: 'kg', sets: [{ value: 45, reps: 8 }] }],
}

function file(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    format: 'ai-coach-backup',
    version: 1,
    exportedAt: '2026-12-20T10:00:00.000Z',
    weighIns: [
      { date: '2026-10-02', weightKg: 70.15 },
      { date: '2026-10-01', weightKg: 70.4 },
    ],
    measurements: [{ date: '2026-10-05', values: { chest: 95, neck: 33 } }],
    ...overrides,
  })
}

describe('parseBackup', () => {
  it('accepts a valid file and sorts records by date', () => {
    const result = parseBackup(file(), TODAY)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.weighIns.map((w) => w.date)).toEqual(['2026-10-01', '2026-10-02'])
    expect(result.backup.measurements[0].values).toEqual({ chest: 95, neck: 33 })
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
          { date: '2026-10-01', weightKg: 8 },
          { date: '2026-02-30', weightKg: 80 },
          { date: '2026-12-21', weightKg: 80.123 },
          { date: '2026-10-01', weightKg: 80 },
        ],
        measurements: [
          { date: '2026-10-05', values: {} },
          { date: '2026-10-06', values: { chest: 95.25, ears: 3 } },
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
      'Weigh-in 4 repeats the date 2026-10-01.',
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

describe('parseBackup, logged workouts', () => {
  it('reads them, oldest first, and a file without them has none', () => {
    const later = { ...WORKOUT, date: '2026-12-20' }
    const result = parseBackup(file({ version: 2, workouts: [later, WORKOUT] }), TODAY)
    expect(result.ok && result.backup.workouts).toEqual([WORKOUT, later])

    const without = parseBackup(file({ version: 2 }), TODAY)
    expect(without.ok && without.backup.workouts).toEqual([])
  })

  it('says where each problem is', () => {
    const [squat] = WORKOUT.exercises
    const workouts = [
      WORKOUT,
      { ...WORKOUT, date: '2026-12-21' },
      { ...WORKOUT, exercises: [{ ...squat, sets: [{ value: 45 }, { value: 600, reps: 8 }] }] },
    ]
    const result = parseBackup(file({ version: 2, workouts }), TODAY)
    expect(result.ok ? [] : result.problems).toEqual([
      'Workout 2, date is in the future.',
      'Workout 3, exercise 1, set 2, value must be 0–500.',
      'Workout 3 repeats the date 2026-12-19.',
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
      {
        weighIns: [{ date: '2026-12-01', weightKg: 81 }],
        measurements: [{ date: '2026-12-04', values: { waistHigh: 79 } }],
        trainingPlan: DEMO_PLAN,
        workouts: [WORKOUT],
      },
      new Date('2026-12-20T10:00:00Z'),
    )
    expect(parseBackup(JSON.stringify(backup), TODAY)).toEqual({ ok: true, backup })
  })
})

describe('countMerge', () => {
  it('counts new, replaced and identical dates', () => {
    const existing = [
      { date: '2026-10-01', weightKg: 70.4 },
      { date: '2026-10-02', weightKg: 70 },
      { date: '2026-12-19', weightKg: 78 },
    ]
    const incoming = [
      { date: '2026-10-01', weightKg: 70.4 },
      { date: '2026-10-02', weightKg: 70.15 },
      { date: '2026-10-03', weightKg: 69.8 },
    ]
    expect(countMerge(existing, incoming)).toEqual({ added: 1, replaced: 1, unchanged: 1 })
  })

  it('treats the same values in another key order as identical', () => {
    const existing = [{ date: '2026-10-05', values: { neck: 33, chest: 95 } }]
    const incoming = [{ date: '2026-10-05', values: { chest: 95, neck: 33 } }]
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
