// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBrowserStorage } from './json-storage'

describe('getBrowserStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns localStorage when it can be written to', () => {
    expect(getBrowserStorage()).toBe(window.localStorage)
  })

  it('returns null instead of throwing when writes are blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    expect(getBrowserStorage()).toBeNull()
  })
})
