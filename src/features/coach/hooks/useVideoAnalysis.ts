import { useCallback, useState } from 'react'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { angle, trunkLeanDegrees } from '../domain/geometry'
import { LANDMARK, nearSide } from '../domain/landmarks'
import { isReadyToAnalyse, seekTo } from '../media/video'
import type { MonotonicClock } from '../domain/monotonic-clock'
import { analyseSet, type SetAnalysis } from '../domain/analysis'
import type { FrameSample } from '../domain/types'

/** Seconds between samples. 0.1 gives roughly ten samples per second of video. */
const SAMPLE_STEP_SECONDS = 0.1

type Options = {
  videoRef: React.RefObject<HTMLVideoElement | null>
  landmarkerRef: React.RefObject<PoseLandmarker | null>
  clock: MonotonicClock
  /**
   * Runs once before the walk starts. The analysis needs exclusive use of the
   * model, so this is where the caller stops the overlay loop. Required rather
   * than optional, because forgetting it is the bug that broke the app.
   */
  prepare: () => void
}

export type VideoAnalysis = {
  analyse: () => Promise<void>
  reset: () => void
  /** 0 to 1 while running, null when idle. */
  progress: number | null
  samples: FrameSample[] | null
  analysis: SetAnalysis | null
  error: string | null
  isRunning: boolean
}

/**
 * Walks the whole clip and turns it into numbers.
 *
 * Every later feature - rep detection, depth comparison, coaching text - reads
 * the array this produces and nothing else.
 */
export function useVideoAnalysis({
  videoRef,
  landmarkerRef,
  clock,
  prepare,
}: Options): VideoAnalysis {
  const [progress, setProgress] = useState<number | null>(null)
  const [samples, setSamples] = useState<FrameSample[] | null>(null)
  const [analysis, setAnalysis] = useState<SetAnalysis | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reset = useCallback(() => {
    setSamples(null)
    setAnalysis(null)
    setError(null)
    setProgress(null)
  }, [])

  const analyse = useCallback(async () => {
    const video = videoRef.current
    const landmarker = landmarkerRef.current
    if (!video || !landmarker) return
    if (progress !== null) return // already running

    // A clip whose metadata has not loaded has a duration of NaN, and the loop
    // below would simply never run - zero samples, no error, nothing on screen.
    if (!isReadyToAnalyse(video)) {
      setError('The video is still loading. Try again in a second.')
      return
    }

    prepare()
    video.pause()

    const collected: FrameSample[] = []

    setSamples(null)
    setAnalysis(null)
    setError(null)
    setProgress(0)

    try {
      for (let t = 0; t < video.duration - 0.05; t += SAMPLE_STEP_SECONDS) {
        await seekTo(video, t)

        const result = landmarker.detectForVideo(video, clock.timestampFor(t))
        const points = result.landmarks[0]
        const world = result.worldLandmarks[0]

        if (points && world) {
          const side = nearSide(points)
          const shoulder =
            side.hip === LANDMARK.RIGHT_HIP ? LANDMARK.RIGHT_SHOULDER : LANDMARK.LEFT_SHOULDER

          collected.push({
            t: Number(t.toFixed(2)),
            // hipY comes from the normalized points (screen space) because it
            // is a position; kneeAngle comes from world space because it is a
            // measurement. That split is deliberate.
            hipY: points[side.hip].y,
            kneeAngle: angle(world[side.hip], world[side.knee], world[side.ankle]),
            trunkLean: trunkLeanDegrees(
              points[shoulder],
              points[side.hip],
              video.videoWidth,
              video.videoHeight,
            ),
            confidence: side.confidence,
          })
        }

        setProgress(t / video.duration)
      }

      setSamples(collected)
      setAnalysis(analyseSet(collected))
    } catch (err) {
      // Without this the rejection is unhandled, the loop dies silently and
      // progress stays stuck - the button looks frozen for the rest of the
      // session with no clue as to why.
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setProgress(null)
    }
  }, [videoRef, landmarkerRef, clock, prepare, progress])

  return { analyse, reset, progress, samples, analysis, error, isRunning: progress !== null }
}
