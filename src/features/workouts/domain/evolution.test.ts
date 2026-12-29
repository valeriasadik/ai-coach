import { describe, expect, it } from 'vitest'
import { comparable, describeChange, plotOf, unitsOf } from './evolution'
import type { Load } from './load'
import type { SessionPoint, When } from './timeline'

function point(when: number | string, load: Load, rest: Partial<SessionPoint> = {}): SessionPoint {
  const place: When = typeof when === 'number' ? { number: when } : { date: when }
  return { when: place, load, reps: [], otherSets: [], differentSetup: false, ...rest }
}
const kg = (value: number): Load => ({ value, unit: 'kg' })
const plates = (value: number, extraKg?: number): Load => ({ value, unit: 'plates', extraKg })

describe('comparable (criterion 4)', () => {
  const timeline = [
    point(1, plates(13)),
    point(2, kg(30)),
    point(3, kg(60), { differentSetup: true }),
    point(4, kg(32.5)),
  ]

  it('never puts plates and kg together, nor another machine', () => {
    expect(comparable(timeline, 'kg').map((item) => item.load.value)).toEqual([30, 32.5])
    expect(comparable(timeline, 'plates')).toHaveLength(1)
  })

  it('shows no change between plates and kg', () => {
    const two = timeline.slice(0, 2)
    expect(describeChange(comparable(two, 'kg'), 'lifted')).toBeNull()
    expect(describeChange(comparable(two, 'plates'), 'lifted')).toBeNull()
  })

  it('lists the unit in use first, even if the last session was elsewhere', () => {
    const elsewhere = point(5, { value: 40, unit: 'lb' }, { differentSetup: true })
    expect(unitsOf([...timeline, elsewhere])).toEqual(['kg', 'lb', 'plates'])
    expect(unitsOf([])).toEqual([])
  })
})

describe('describeChange', () => {
  const change = (first: Load, last: Load, meaning: 'lifted' | 'assistance' = 'lifted') =>
    describeChange([point(1, first), point(2, last)], meaning)?.load

  it('says what changed, with its sign and since when', () => {
    expect(change(kg(46), kg(60))).toBe('+14 kg since session 1')
    expect(change(kg(60), kg(57.5))).toBe('-2.5 kg since session 1')
    expect(change(kg(45.3), kg(47.6))).toBe('+2.3 kg since session 1')
    const dated = [point('2027-01-02', kg(40)), point('2027-01-09', kg(45))]
    expect(describeChange(dated, 'lifted')?.load).toBe('+5 kg since 2 Jan 2027')
  })

  it('says assistance in words, because less is harder (criterion 5)', () => {
    expect(change(kg(50), kg(40), 'assistance')).toBe('10 kg less assistance since session 1')
    expect(change(kg(40), kg(45), 'assistance')).toBe('5 kg more assistance since session 1')
  })

  it('compares plates and the add-on weight apart', () => {
    expect(change(plates(3), plates(4))).toBe('+1 plate since session 1')
    expect(change(plates(3), plates(3, 2.3))).toBe('+2.3 kg since session 1')
    expect(change(plates(3, 2.3), plates(5))).toBe('+2 plates, -2.3 kg since session 1')
  })

  it('shows the reps when the load is the same (criterion 6)', () => {
    const then = point(1, kg(12.5), { reps: [8, 6, 5] })
    const now = point(2, kg(12.5), { reps: [10, 10, 10] })
    expect(describeChange([then, now], 'lifted')).toEqual({
      load: 'Same load as in session 1',
      reps: 'Reps then: 8, 6, 5. Now: 10, 10, 10.',
    })
    expect(describeChange([then, then], 'lifted')?.reps).toBeNull()
    expect(describeChange([point(1, kg(12.5)), now], 'lifted')?.reps).toBeNull()
  })
})

describe('plotOf', () => {
  it('leaves an empty place between numbered and dated sessions', () => {
    const timeline = [point(1, kg(40)), point(2, kg(45)), point('2027-01-02', kg(45))]
    const plot = plotOf(timeline, 'kg')
    expect(plot.points.map((item) => item.position)).toEqual([0, 1, 3])
    expect(plot.breakAt).toBe(2)
  })

  it('keeps the place of the sessions in another unit, and has no break with one group', () => {
    const plot = plotOf([point(1, kg(40)), point(2, plates(4)), point(3, kg(45))], 'kg')
    expect(plot.points.map((item) => item.position)).toEqual([0, 2])
    expect(plot.breakAt).toBeNull()
  })
})
