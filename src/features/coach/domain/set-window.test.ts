import { describe, expect, it } from 'vitest'
import { LEFT_LEG } from './landmarks'
import { findSetWindow, inWindow } from './set-window'
import type { FramingFrame } from './types'

const SIZE = { width: 1080, height: 1920 }
const STEP = 0.1
const HEAD = 0

/** What one stretch of the clip looks like. Scale 1 is the person in their place. */
type Stretch = { seconds: number; scale?: number; feetSeen?: boolean; headSeen?: boolean }

function clip(...stretches: Stretch[]): FramingFrame[] {
  const frames: FramingFrame[] = []
  for (const { seconds, scale = 1, feetSeen = true, headSeen = true } of stretches) {
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const points = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.3 }))
      points[HEAD] = { x: 0.5, y: 0.1, visibility: headSeen ? 0.9 : 0.1 }
      points[LEFT_LEG.shoulder] = { x: 0.5, y: 0.8 - 0.5 * scale, visibility: 0.9 }
      points[LEFT_LEG.hip] = { x: 0.5, y: 0.8 - 0.3 * scale, visibility: 0.9 }
      points[LEFT_LEG.knee] = { x: 0.5, y: 0.8 - 0.15 * scale, visibility: 0.9 }
      points[LEFT_LEG.ankle] = { x: 0.5, y: 0.8, visibility: feetSeen ? 0.9 : 0.1 }
      frames.push({ t: Number((frames.length * STEP).toFixed(3)), points })
    }
  }
  return frames
}

describe('inWindow', () => {
  const items = [{ t: 0 }, { t: 1 }, { t: 2 }, { t: 3 }]

  it('keeps what falls inside, both ends included', () => {
    expect(inWindow(items, { start: 1, end: 2 })).toEqual([{ t: 1 }, { t: 2 }])
  })

  it('keeps everything when there is no window', () => {
    expect(inWindow(items, null)).toEqual(items)
  })
})

describe('findSetWindow', () => {
  it('leaves out the walk from the phone and back', () => {
    const frames = clip({ seconds: 2, scale: 1.6 }, { seconds: 10 }, { seconds: 3, scale: 1.6 })
    expect(findSetWindow(frames, SIZE)).toEqual({ start: 2, end: 11.9 })
  })

  it('keeps the whole clip when there is no walking', () => {
    expect(findSetWindow(clip({ seconds: 6 }), SIZE)).toEqual({ start: 0, end: 5.9 })
  })

  it('keeps the bottom of a rep filmed from the front, where the body looks shorter', () => {
    const rep = [{ seconds: 2 }, { seconds: 1.5, scale: 0.6 }]
    const frames = clip(...rep, ...rep, { seconds: 2 })
    expect(findSetWindow(frames, SIZE)).toEqual({ start: 0, end: 8.9 })
  })

  it('keeps a rep where the head goes out of frame', () => {
    const frames = clip({ seconds: 3 }, { seconds: 1, headSeen: false }, { seconds: 3 })
    expect(findSetWindow(frames, SIZE)).toEqual({ start: 0, end: 6.9 })
  })

  it('leaves out the part where the feet are not seen', () => {
    const frames = clip({ seconds: 2, feetSeen: false }, { seconds: 6 })
    expect(findSetWindow(frames, SIZE)).toEqual({ start: 2, end: 7.9 })
  })

  it('does not end the set for a few badly read frames', () => {
    const frames = clip({ seconds: 4 }, { seconds: 0.3, scale: 2 }, { seconds: 4 })
    expect(findSetWindow(frames, SIZE)).toEqual({ start: 0, end: 8.2 })
  })

  it('keeps the longest part when a longer walk splits the clip', () => {
    const frames = clip({ seconds: 3 }, { seconds: 1, scale: 1.6 }, { seconds: 6 })
    expect(findSetWindow(frames, SIZE)).toEqual({ start: 4, end: 9.9 })
  })

  it('finds nothing when no part is long enough, or nobody was seen', () => {
    expect(findSetWindow(clip({ seconds: 1.5 }), SIZE)).toBeNull()
    expect(findSetWindow([], SIZE)).toBeNull()
  })
})
