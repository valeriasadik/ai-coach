import { describe, expect, it, vi } from 'vitest'
import { isReadyToAnalyse, seekTo, wakeDecoder } from './video'

/**
 * A stand-in for a <video> element with only the parts these functions touch.
 * No jsdom needed: the functions were written against a small surface on
 * purpose.
 */
function fakeVideo(options: { emitSeeked?: boolean } = {}) {
  const { emitSeeked = true } = options
  const listeners: Record<string, Array<() => void>> = {}

  return {
    currentTime: 0,
    duration: 15,
    readyState: 4,
    addEventListener(type: string, fn: () => void) {
      ;(listeners[type] ??= []).push(fn)
    },
    removeEventListener(type: string, fn: () => void) {
      listeners[type] = (listeners[type] ?? []).filter((f) => f !== fn)
    },
    /** Pretend the browser finished seeking. */
    fireSeeked() {
      for (const fn of [...(listeners.seeked ?? [])]) fn()
    },
    get seekedListeners() {
      return listeners.seeked?.length ?? 0
    },
    set _(_v: never) {},
    emitSeeked,
  }
}

describe('seekTo', () => {
  it('moves the video and resolves once the frame has arrived', async () => {
    const video = fakeVideo()
    const promise = seekTo(video as unknown as HTMLVideoElement, 4.2)

    expect(video.currentTime).toBe(4.2)

    video.fireSeeked()
    await expect(promise).resolves.toBeUndefined()
  })

  it('does not resolve before the frame has arrived', async () => {
    const video = fakeVideo()
    let resolved = false

    seekTo(video as unknown as HTMLVideoElement, 1).then(() => {
      resolved = true
    })

    // Give the microtask queue a chance to run.
    await Promise.resolve()
    expect(resolved).toBe(false)
  })

  it('gives up after the timeout instead of hanging for ever', async () => {
    vi.useFakeTimers()
    try {
      const video = fakeVideo()
      const promise = seekTo(video as unknown as HTMLVideoElement, 1, 3000)

      vi.advanceTimersByTime(3000)
      await expect(promise).resolves.toBeUndefined()
    } finally {
      vi.useRealTimers()
    }
  })

  it('leaves no listener behind after it resolves', async () => {
    const video = fakeVideo()
    const promise = seekTo(video as unknown as HTMLVideoElement, 1)

    video.fireSeeked()
    await promise

    expect(video.seekedListeners).toBe(0)
  })
})

describe('isReadyToAnalyse', () => {
  it('accepts a loaded video', () => {
    expect(isReadyToAnalyse(fakeVideo() as unknown as HTMLVideoElement)).toBe(true)
  })

  it('rejects a video whose metadata has not loaded', () => {
    // This is the real failure: duration is NaN, so the analysis loop never
    // runs, collects zero samples and shows nothing, with no error anywhere.
    const video = { ...fakeVideo(), duration: Number.NaN }
    expect(isReadyToAnalyse(video as unknown as HTMLVideoElement)).toBe(false)
  })

  it('rejects a video with no decoded frame yet', () => {
    const video = { ...fakeVideo(), readyState: 0 }
    expect(isReadyToAnalyse(video as unknown as HTMLVideoElement)).toBe(false)
  })

  it('rejects a stream with no duration', () => {
    const video = { ...fakeVideo(), duration: Infinity }
    expect(isReadyToAnalyse(video as unknown as HTMLVideoElement)).toBe(false)
  })
})

describe('wakeDecoder', () => {
  it('plays muted then pauses', async () => {
    const calls: string[] = []
    const video = {
      muted: false,
      play: () => {
        calls.push('play')
        return Promise.resolve()
      },
      pause: () => calls.push('pause'),
    } as unknown as HTMLVideoElement
    await wakeDecoder(video)
    expect(video.muted).toBe(true)
    expect(calls).toEqual(['play', 'pause'])
  })

  it('carries on when the browser refuses to play', async () => {
    const video = {
      muted: false,
      play: () => Promise.reject(new DOMException('Not allowed', 'NotAllowedError')),
      pause: () => undefined,
    } as unknown as HTMLVideoElement
    await expect(wakeDecoder(video)).resolves.toBeUndefined()
  })
})
