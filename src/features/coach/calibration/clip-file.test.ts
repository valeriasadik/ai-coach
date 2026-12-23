import { describe, expect, it } from 'vitest'
import { reviewSet } from '../domain/review'
import { clipFileSchema, toClipFile, truthFileSchema } from './clip-file'

const SIZE = { width: 478, height: 850 }

function clipInput() {
  const points = Array.from({ length: 33 }, (_, i) => ({ x: i / 33, y: 0.5, visibility: 0.9 }))
  const world = Array.from({ length: 33 }, (_, i) => ({ x: i / 100, y: -0.2, z: 1 / 3 }))
  const frames = [{ t: 0, points }]
  return {
    clip: 'bad-squat',
    size: SIZE,
    heightCm: 165,
    frames,
    world: [world],
    review: reviewSet({ samples: [], frames, size: SIZE }),
  }
}

describe('toClipFile', () => {
  it('keeps every point, on screen and in the world, as plain numbers', () => {
    const file = toClipFile(clipInput())

    expect(file.frames[0].points[1]).toEqual([0.030303, 0.5, 0.9])
    expect(file.frames[0].world[2]).toEqual([0.02, -0.2, 0.333333])
    expect(file).toMatchObject({ clip: 'bad-squat', size: SIZE, heightCm: 165 })
  })

  it('reads back the same after a trip through JSON', () => {
    const file = toClipFile(clipInput())
    expect(clipFileSchema.parse(JSON.parse(JSON.stringify(file))).frames).toEqual(file.frames)
  })

  it('refuses a name that could be a path', () => {
    expect(() => toClipFile({ ...clipInput(), clip: '../secret' })).toThrow()
  })
})

describe('truthFileSchema', () => {
  const rep = {
    bottomT: 4,
    depth: 'ok',
    balance: 'fault',
    feet: 'ok',
    fullStand: 'unsure',
    note: '',
  }
  const truth = {
    version: 1,
    clip: 'bad-squat',
    judgedBy: 'claude',
    confirmed: false,
    set: { start: 2, end: 9 },
    fix: 'balance',
    reps: [rep],
    knownMistakes: [],
  }

  it('accepts a judged clip', () => {
    expect(truthFileSchema.safeParse(truth).success).toBe(true)
  })

  it('refuses a verdict it does not know', () => {
    const typo = { ...truth, reps: [{ ...rep, depth: 'good' }] }
    expect(truthFileSchema.safeParse(typo).success).toBe(false)
  })
})
