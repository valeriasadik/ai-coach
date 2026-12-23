import { describe, expect, it } from 'vitest'
import { clipNameFrom, isClipName } from './clip-name'

describe('clipNameFrom', () => {
  it.each([
    ['Bad squat 2.mp4', 'bad-squat-2'],
    ['Good squat in front.MOV', 'good-squat-in-front'],
    ['Sentadilla día 1.mp4', 'sentadilla-dia-1'],
    ['IMG_1234.v2.mov', 'img-1234-v2'],
    ['../../secret.mp4', 'secret'],
    ['???.mp4', 'clip'],
  ])('turns %s into %s', (fileName, name) => {
    expect(clipNameFrom(fileName)).toBe(name)
    expect(isClipName(name)).toBe(true)
  })

  it('stays valid when a long name is cut at a hyphen', () => {
    expect(isClipName(clipNameFrom(`${'a'.repeat(79)} b.mp4`))).toBe(true)
  })
})

describe('isClipName', () => {
  it.each(['', '../x', 'a/b', 'a\\b', 'a.truth', 'Bad', 'a--b', '-a', 'a'.repeat(81)])(
    'refuses "%s"',
    (name) => {
      expect(isClipName(name)).toBe(false)
    },
  )
})
