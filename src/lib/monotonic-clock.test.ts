import { describe, expect, it } from 'vitest'
import { createMonotonicClock } from './monotonic-clock'

/**
 * These are regression tests for a real bug.
 *
 * MediaPipe in VIDEO mode threw INVALID_ARGUMENT when it was handed a
 * timestamp that had gone backwards, the rejection was never caught, and the
 * analyse button stayed disabled for the rest of the session. Every test here
 * describes a way video time moves backwards in normal use.
 */
describe('createMonotonicClock', () => {
  it('turns seconds into milliseconds while time moves forward', () => {
    const clock = createMonotonicClock()

    expect(clock.timestampFor(0)).toBe(0)
    expect(clock.timestampFor(1)).toBe(1000)
    expect(clock.timestampFor(2.5)).toBe(2500)
  })

  it('never goes backwards when the video is replayed from the start', () => {
    const clock = createMonotonicClock()

    clock.timestampFor(0)
    const atEnd = clock.timestampFor(15)
    const afterRewind = clock.timestampFor(0)

    expect(afterRewind).toBeGreaterThan(atEnd)
  })

  it('keeps the spacing between frames after a rewind', () => {
    const clock = createMonotonicClock()

    clock.timestampFor(15) // play to the end

    // Walk the clip again from the beginning, 100 ms apart.
    const first = clock.timestampFor(0)
    const second = clock.timestampFor(0.1)
    const third = clock.timestampFor(0.2)

    expect(second - first).toBeCloseTo(100)
    expect(third - second).toBeCloseTo(100)
  })

  it('never returns the same timestamp twice, even for the same frame', () => {
    const clock = createMonotonicClock()

    // Pausing and re-detecting on a still frame asks for the same time twice.
    const a = clock.timestampFor(4.2)
    const b = clock.timestampFor(4.2)
    const c = clock.timestampFor(4.2)

    expect(b).toBeGreaterThan(a)
    expect(c).toBeGreaterThan(b)
  })

  it('stays monotonic across a long interleaved session', () => {
    const clock = createMonotonicClock()

    // Play a bit, analyse the whole clip, play again, analyse again - the
    // exact sequence that used to break the app.
    const times = [
      ...[0, 0.5, 1, 1.5, 2], // playing
      ...Array.from({ length: 20 }, (_, i) => i * 0.1), // analysis walk
      ...[3, 3.5, 4], // playing again
      ...Array.from({ length: 20 }, (_, i) => i * 0.1), // analysis walk again
    ]

    let previous = -Infinity
    for (const t of times) {
      const stamp = clock.timestampFor(t)
      expect(stamp).toBeGreaterThan(previous)
      previous = stamp
    }
  })

  it('gives each clock its own timeline', () => {
    const a = createMonotonicClock()
    const b = createMonotonicClock()

    a.timestampFor(100)

    expect(b.timestampFor(0)).toBe(0)
  })
})
