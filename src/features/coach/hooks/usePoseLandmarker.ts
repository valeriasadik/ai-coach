import { useCallback, useEffect, useRef, useState } from 'react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import { createMonotonicClock, type MonotonicClock } from '../domain/monotonic-clock'

const WASM_PATH = '/wasm'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'

export type ModelState = 'idle' | 'loading' | 'ready' | 'failed'

export type PoseSession = {
  /** The loaded model. Null until the state is 'ready'. */
  landmarkerRef: React.RefObject<PoseLandmarker | null>
  state: ModelState
  error: string | null
  /**
   * Start the download. Safe to call repeatedly: the first call owns the
   * work and every later one waits on the same promise.
   */
  load: () => Promise<void>
  /** Every call to the model must take its timestamp from here. */
  clock: MonotonicClock
}

/**
 * Loads the pose model on demand and owns the clock that feeds it.
 *
 * On demand, not on mount. The runtime and the model are about 24 MB between
 * them, and downloading that when the page opens makes every visitor pay for
 * a video they may never choose. Starting at the moment a clip is picked
 * costs the same bytes to the people who use it and nothing to the people
 * who are only looking.
 *
 * The clock lives here rather than in a component because it is the model
 * that demands monotonic timestamps - whoever holds the model holds the
 * clock, and then no caller can forget to use it.
 */
export function usePoseLandmarker(): PoseSession {
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const [state, setState] = useState<ModelState>('idle')
  const [error, setError] = useState<string | null>(null)

  // Lazy ref: createMonotonicClock() must run once, not on every render.
  const clockRef = useRef<MonotonicClock | null>(null)
  if (clockRef.current === null) {
    clockRef.current = createMonotonicClock()
  }

  // Holding the promise rather than a boolean makes load() idempotent even
  // when it is called twice before the first download has finished.
  const inFlightRef = useRef<Promise<void> | null>(null)

  const load = useCallback(() => {
    if (inFlightRef.current) return inFlightRef.current

    const work = (async () => {
      setState('loading')
      setError(null)

      try {
        const fileset = await FilesetResolver.forVisionTasks(WASM_PATH)
        const landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numPoses: 1,
        })

        landmarkerRef.current = landmarker
        setState('ready')
      } catch (err) {
        setState('failed')
        setError(err instanceof Error ? err.message : String(err))
        // Let a later attempt retry rather than fail for ever.
        inFlightRef.current = null
      }
    })()

    inFlightRef.current = work
    return work
  }, [])

  // Nothing is downloaded on mount any more, so StrictMode's double mount has
  // nothing to leak. This only closes the model when the page goes away.
  useEffect(() => {
    return () => {
      landmarkerRef.current?.close()
      landmarkerRef.current = null
      inFlightRef.current = null
    }
  }, [])

  return { landmarkerRef, state, error, load, clock: clockRef.current }
}
