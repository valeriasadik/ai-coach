// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useToday } from './useToday'

describe('useToday', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('moves to the new day when the app comes back to the foreground', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 18, 23, 50))
    const { result } = renderHook(() => useToday())
    expect(result.current).toBe('2026-12-18')

    vi.setSystemTime(new Date(2026, 11, 19, 7, 30))
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(result.current).toBe('2026-12-19')
  })
})
