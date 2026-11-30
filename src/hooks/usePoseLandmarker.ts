import { useEffect, useRef, useState } from 'react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import { createMonotonicClock, type MonotonicClock } from '../lib/monotonic-clock'

const WASM_PATH = '/wasm'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'

export type PoseSession = {
  /** The loaded model. Null until `ready` is true. */
  landmarkerRef: React.RefObject<PoseLandmarker | null>
  ready: boolean
  error: string | null
  /** Every call to the model must take its timestamp from here. */
  clock: MonotonicClock
}

/**
 * Loads the pose model once and owns the clock that feeds it.
 *
 * The clock lives here rather than in a component because it is the model that
 * demands monotonic timestamps - whoever holds the model holds the clock, and
 * then no caller can forget to use it.
 */
export function usePoseLandmarker(): PoseSession {
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Lazy ref: createMonotonicClock() must run once, not on every render.
  const clockRef = useRef<MonotonicClock | null>(null)
  if (clockRef.current === null) {
    clockRef.current = createMonotonicClock()
  }

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const fileset = await FilesetResolver.forVisionTasks(WASM_PATH)
        const landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numPoses: 1,
        })

        if (cancelled) {
          landmarker.close()
          return
        }

        landmarkerRef.current = landmarker
        setReady(true)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err))
        }
      }
    }

    load()

    // StrictMode runs effects twice in development, so undoing this is not
    // optional: without it the first model is leaked.
    return () => {
      cancelled = true
      landmarkerRef.current?.close()
      landmarkerRef.current = null
      setReady(false)
    }
  }, [])

  return { landmarkerRef, ready, error, clock: clockRef.current }
}
