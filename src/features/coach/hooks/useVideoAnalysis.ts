import { useCallback, useRef, useState } from 'react'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { toFrameSample, toFrameSamples } from '../domain/frame-sample'
import { clipLeg } from '../domain/landmarks'
import { isReadyToAnalyse, seekTo, wakeDecoder } from '../media/video'
import type { MonotonicClock } from '../domain/monotonic-clock'
import type { SetAnalysis } from '../domain/analysis'
import { reviewSet, type SetReview } from '../domain/review'
import type { FrameSize } from '../domain/framing'
import type { FrameSample, FramingFrame, Point3D } from '../domain/types'

/** "Best" reads every frame of a 30 fps clip; "Faster" one in three. */
export const ACCURACY = {
  best: 1 / 30,
  faster: 1 / 10,
} as const
export type Accuracy = keyof typeof ACCURACY

/** How often, in seconds of video, the provisional review is rebuilt while analysing. */
const LIVE_REVIEW_EVERY_SECONDS = 1

/** One analysed frame, for drawing the analysis while it happens. */
export type LiveFrame = {
  /** The video element being analysed, showing the frame at `t`. Draw from this one. */
  video: HTMLVideoElement
  t: number
  /** 1-based position and the total number of frames to read. */
  index: number
  total: number
  samples: readonly FrameSample[]
  frames: readonly FramingFrame[]
  /** Reps found so far; rebuilt about once a second of video. */
  review: SetReview
}

export type Capture = {
  size: FrameSize
  /** The world points of each analysed frame, in the same order as `frames`. */
  world: Point3D[][]
}

type Options = {
  videoRef: React.RefObject<HTMLVideoElement | null>
  landmarkerRef: React.RefObject<PoseLandmarker | null>
  clock: MonotonicClock
}

export type AnalyseOptions = {
  accuracy?: Accuracy
  /** Called after every analysed frame, with the video showing that frame. */
  onFrame?: (frame: LiveFrame) => void
}

export type VideoAnalysis = {
  analyse: (options?: AnalyseOptions) => Promise<void>
  reset: () => void
  /** 0 to 1 while running, null when idle. */
  progress: number | null
  samples: FrameSample[] | null
  analysis: SetAnalysis | null
  /** Set-up, checks per rep and the one fix. */
  review: SetReview | null
  /** The analysed poses, for the replay. In memory only. */
  frames: FramingFrame[] | null
  /** What else is needed to save the clip as test data. In memory only. */
  capture: Capture | null
  error: string | null
  isRunning: boolean
}

/**
 * Walks the whole clip and turns it into numbers.
 *
 * Every later feature - rep detection, checks, the replay - reads the arrays
 * this produces and nothing else.
 */
export function useVideoAnalysis({ videoRef, landmarkerRef, clock }: Options): VideoAnalysis {
  const [progress, setProgress] = useState<number | null>(null)
  const [samples, setSamples] = useState<FrameSample[] | null>(null)
  const [review, setReview] = useState<SetReview | null>(null)
  const [frames, setFrames] = useState<FramingFrame[] | null>(null)
  const [capture, setCapture] = useState<Capture | null>(null)
  const [error, setError] = useState<string | null>(null)
  // A ref, not state: a second click must be refused before React re-renders.
  const runningRef = useRef(false)

  const reset = useCallback(() => {
    setSamples(null)
    setReview(null)
    setFrames(null)
    setCapture(null)
    setError(null)
    setProgress(null)
  }, [])

  const analyse = useCallback(
    async ({ accuracy = 'best', onFrame }: AnalyseOptions = {}) => {
      const video = videoRef.current
      const landmarker = landmarkerRef.current
      if (!video || !landmarker || runningRef.current) return

      // A clip whose metadata has not loaded has a duration of NaN, and the loop
      // below would simply never run - zero samples, no error, nothing on screen.
      if (!isReadyToAnalyse(video)) {
        setError('The video is still loading. Try again in a second.')
        return
      }

      runningRef.current = true
      // First, before any other await, so it still counts as part of the click.
      await wakeDecoder(video)

      const step = ACCURACY[accuracy]
      const total = Math.max(1, Math.floor((video.duration - 0.05) / step) + 1)
      const size = { width: video.videoWidth, height: video.videoHeight }
      const liveEvery = Math.max(1, Math.round(LIVE_REVIEW_EVERY_SECONDS / step))

      const collected: FrameSample[] = []
      // Kept in memory for the set-up check and the replay; never stored or sent.
      const poses: FramingFrame[] = []
      const worldPoses: Point3D[][] = []
      let live = reviewSet({ samples: [], frames: [], size })

      setSamples(null)
      setReview(null)
      setFrames(null)
      setCapture(null)
      setError(null)
      setProgress(0)

      try {
        for (let i = 0; i < total; i++) {
          // From the index, not by adding `step` up: 1/30 added 900 times drifts.
          const t = Number((i * step).toFixed(3))
          await seekTo(video, t)

          const result = landmarker.detectForVideo(video, clock.timestampFor(t))
          const landmarks = result.landmarks[0]
          const world = result.worldLandmarks[0]

          if (landmarks && world) {
            const points = landmarks.map(({ x, y, visibility }) => ({
              x,
              y,
              visibility: visibility ?? 0,
            }))
            poses.push({ t, points })
            worldPoses.push(world.map(({ x, y, z }) => ({ x, y, z })))
            // Provisional: the best leg so far. All are measured again at the end.
            collected.push(toFrameSample({ t, points, world, size, leg: clipLeg(poses) }))
          }

          if (onFrame) {
            if (i % liveEvery === 0) live = reviewSet({ samples: collected, frames: poses, size })
            onFrame({
              video,
              t,
              index: i + 1,
              total,
              samples: collected,
              frames: poses,
              review: live,
            })
          }

          setProgress((i + 1) / total)
        }

        const measured = toFrameSamples(poses, worldPoses, size)
        setSamples(measured)
        setFrames(poses)
        setCapture({ size, world: worldPoses })
        setReview(reviewSet({ samples: measured, frames: poses, size }))
      } catch (err) {
        // Without this the rejection is unhandled, the loop dies silently and
        // progress stays stuck - the button looks frozen for the rest of the
        // session with no clue as to why.
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        runningRef.current = false
        setProgress(null)
      }
    },
    [videoRef, landmarkerRef, clock],
  )

  return {
    analyse,
    reset,
    progress,
    samples,
    analysis: review?.analysis ?? null,
    review,
    frames,
    capture,
    error,
    isRunning: progress !== null,
  }
}
