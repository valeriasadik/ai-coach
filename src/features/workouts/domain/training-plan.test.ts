import { describe, expect, it } from 'vitest'
import { DEMO_PLAN } from '../../../test/demo-plan'
import {
  findWorkout,
  formatTarget,
  lastUsualSession,
  trainingPlanSchema,
  type EarlierSession,
} from './training-plan'

const SQUAT = DEMO_PLAN.workouts[0].exercises[0]

/** Every problem in a plan with one workout, whose exercises are the given ones. */
function problemsWith(...exercises: Record<string, unknown>[]): string[] {
  const plan = { warmUp: [], workouts: [{ id: 'day-a', name: 'Day A', exercises }] }
  const issues = trainingPlanSchema.safeParse(plan).error?.issues ?? []
  return issues.map((issue) => `${issue.path.slice(4).join('.')} ${issue.message}`.trim())
}

describe('trainingPlanSchema', () => {
  it('accepts a plan and changes nothing in it', () => {
    expect(trainingPlanSchema.parse(DEMO_PLAN)).toEqual(DEMO_PLAN)
  })

  it.each([
    [{ exerciseId: 'burpee' }, 'exerciseId "burpee" is not in the exercise catalogue'],
    [{ sets: 0 }, 'sets must be a whole number, 1–20'],
    [{ reps: 8.5 }, 'reps must be a whole number, 0–100'],
    [{ tempo: 'slow' }, 'tempo must look like 1-2-0-1'],
    [{ weight: 60 }, 'has an unknown field "weight"'],
  ])('rejects an exercise with %j', (change, problem) => {
    expect(problemsWith({ ...SQUAT, ...change })).toEqual([problem])
  })

  it.each(['javascript:alert(1)', 'http://example.com', 'squat video'])(
    'rejects %s as a demo link',
    (demoUrl) => {
      expect(problemsWith({ ...SQUAT, demoUrl })).toEqual(['demoUrl is not an https link'])
    },
  )

  it('rejects the same exercise twice in one workout', () => {
    const plan = {
      warmUp: [],
      workouts: [{ id: 'day-a', name: 'Day A', exercises: [SQUAT, SQUAT] }],
    }
    expect(trainingPlanSchema.safeParse(plan).error?.issues[0].message).toBe('repeats an exercise')
  })

  it('rejects two workouts with the same id', () => {
    const [dayA] = DEMO_PLAN.workouts
    const result = trainingPlanSchema.safeParse({ warmUp: [], workouts: [dayA, dayA] })
    expect(result.error?.issues[0].message).toBe('repeats a workout id')
  })
})

describe('lastUsualSession', () => {
  const session = (number: number, value: number, differentSetup?: true): EarlierSession => ({
    number,
    load: { value, unit: 'kg' },
    ...(differentSetup && { differentSetup }),
  })

  it('takes the newest one, whatever the order in the file', () => {
    expect(lastUsualSession([session(3, 45), session(1, 40)])?.load.value).toBe(45)
  })

  it('skips a different setup (criterion 3)', () => {
    expect(lastUsualSession([session(1, 40), session(2, 70, true)])?.load.value).toBe(40)
  })

  it('falls back to a different setup when there is nothing else', () => {
    expect(lastUsualSession([session(1, 60, true), session(2, 70, true)])?.load.value).toBe(70)
  })

  it('is null for an exercise never done', () => {
    expect(lastUsualSession([])).toBeNull()
  })
})

describe('reading a plan', () => {
  it('finds a workout by id', () => {
    expect(findWorkout(DEMO_PLAN, 'day-b')?.name).toBe('Day B')
    expect(findWorkout(DEMO_PLAN, 'leg-day')).toBeNull()
    expect(findWorkout(DEMO_PLAN, undefined)).toBeNull()
  })

  it('writes the target of an exercise', () => {
    expect(formatTarget(SQUAT)).toBe('3 × 8')
    expect(formatTarget({ ...SQUAT, sets: 2, reps: 12, perSide: true })).toBe('2 × 12 per side')
  })
})
