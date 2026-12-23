// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { VideoAnalysis } from './hooks/useVideoAnalysis'

const analysisState: { current: VideoAnalysis } = {
  current: {
    analyse: vi.fn(),
    reset: vi.fn(),
    progress: null,
    samples: null,
    analysis: null,
    review: null,
    frames: null,
    capture: null,
    error: null,
    isRunning: false,
  },
}

vi.mock('./hooks/useVideoAnalysis', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useVideoAnalysis: () => analysisState.current,
}))

vi.mock('./hooks/usePoseLandmarker', () => ({
  usePoseLandmarker: () => ({
    landmarkerRef: { current: null },
    state: 'ready',
    error: null,
    load: vi.fn(),
    clock: { timestampFor: (t: number) => t * 1000 },
  }),
}))

const { default: CoachPage } = await import('./CoachPage')

describe('CoachPage', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:clip')
    URL.revokeObjectURL = vi.fn()
    analysisState.current = { ...analysisState.current, isRunning: false, progress: null }
  })

  it('keeps the same video element when grading starts', () => {
    const { container, rerender } = render(<CoachPage />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'set.mp4', { type: 'video/mp4' })] },
    })

    const before = container.querySelector('video')
    expect(before).not.toBeNull()

    // Grading starts: the steps hide and the live canvas appears.
    analysisState.current = { ...analysisState.current, isRunning: true, progress: 0.2 }
    rerender(<CoachPage />)

    expect(screen.getByRole('region', { name: 'Analysing your set' })).toBeInTheDocument()
    // The analysis seeks this element and the canvas draws it: it must not be replaced.
    expect(container.querySelector('video')).toBe(before)
  })
})
