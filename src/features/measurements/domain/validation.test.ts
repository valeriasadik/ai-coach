import { describe, expect, it } from 'vitest'
import type { MeasurementSession } from './types'
import {
  createMeasurementSchema,
  EMPTY_SESSION_MESSAGE,
  emptyFormValues,
  findJumps,
  type MeasurementFormInput,
} from './validation'

const TODAY = '2026-12-18'
const schema = createMeasurementSchema(TODAY)

function input(
  values: Partial<MeasurementFormInput['values']>,
  date = TODAY,
): MeasurementFormInput {
  return { date, values: { ...emptyFormValues(), ...values } }
}

function issues(form: MeasurementFormInput) {
  const result = schema.safeParse(form)
  return result.success
    ? []
    : result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }))
}

describe('createMeasurementSchema', () => {
  it('keeps only the filled values', () => {
    expect(schema.parse(input({ waistHigh: '81', arm: ' 30.5 ' }))).toEqual({
      date: TODAY,
      values: { arm: 30.5, waistHigh: 81 },
    })
  })

  it('accepts a comma as decimal separator (criterion 7)', () => {
    expect(schema.parse(input({ neck: '34,5' })).values).toEqual({ neck: 34.5 })
  })

  it('blocks a form with nothing filled in (criterion 5)', () => {
    expect(issues(input({}))).toEqual([{ path: 'values', message: EMPTY_SESSION_MESSAGE }])
  })

  it.each([
    ['9.9', 'Enter a value between 10 and 250 cm.'],
    ['250.1', 'Enter a value between 10 and 250 cm.'],
    ['80.25', 'Use at most 1 decimal.'],
    ['eighty', 'Enter a number, for example 80.5.'],
  ])('blocks %j with a message on that field (criterion 6)', (value, message) => {
    expect(issues(input({ hip: value, arm: '30' }))).toEqual([{ path: 'values.hip', message }])
  })

  it('accepts the exact limits', () => {
    expect(schema.safeParse(input({ hip: '10', arm: '250' })).success).toBe(true)
  })

  it('blocks a future date (criterion 8)', () => {
    expect(issues(input({ hip: '100' }, '2026-12-19'))).toEqual([
      { path: 'date', message: 'The date cannot be in the future.' },
    ])
  })
})

describe('findJumps (criterion 10)', () => {
  const sessions: MeasurementSession[] = [
    { date: '2026-12-01', values: { neck: 34, arm: 30 } },
    { date: '2026-12-08', values: { arm: 31 } },
  ]

  it('lists a value more than 4 cm from the previous value of the same type', () => {
    expect(findJumps(sessions, { date: '2026-12-15', values: { neck: 26, arm: 31.5 } })).toEqual([
      { type: 'neck', previous: { date: '2026-12-01', valueCm: 34 }, differenceCm: -8 },
    ])
  })

  it('uses the latest earlier session that has that measurement', () => {
    expect(findJumps(sessions, { date: '2026-12-15', values: { arm: 36 } })).toEqual([
      { type: 'arm', previous: { date: '2026-12-08', valueCm: 31 }, differenceCm: 5 },
    ])
  })

  it('does not warn at exactly 4 cm', () => {
    expect(findJumps(sessions, { date: '2026-12-15', values: { arm: 35 } })).toEqual([])
  })

  it('has nothing to compare for a first value', () => {
    expect(findJumps(sessions, { date: '2026-12-15', values: { calf: 80 } })).toEqual([])
    expect(findJumps([], { date: '2026-12-15', values: { neck: 26 } })).toEqual([])
  })

  it('ignores later sessions, the session being replaced and the one being edited', () => {
    const withLater = [...sessions, { date: '2026-12-20', values: { neck: 20 } }]
    expect(findJumps(withLater, { date: '2026-12-15', values: { neck: 34 } })).toEqual([])
    expect(
      findJumps(
        sessions,
        { date: '2026-12-09', values: { arm: 40 } },
        { ignoreDate: '2026-12-08' },
      ),
    ).toEqual([{ type: 'arm', previous: { date: '2026-12-01', valueCm: 30 }, differenceCm: 10 }])
  })
})
