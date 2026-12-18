import { useCallback, useEffect, useRef } from 'react'
import { DrawingUtils, PoseLandmarker } from '@mediapipe/tasks-vision'
import type { MonotonicClock } from '../domain/monotonic-clock'
import { drawJointNumbers } from '../media/draw-joints'

// Bones in white so they read over any gym floor; joints in the interface's
// own yellow, so what is measured and the button that measures it are the
// same colour wherever you look.
const SKELETON_COLOUR = '#ffffff'
const JOINT_COLOUR = '#ffd600'

type Options = {
  videoRef: React.RefObject<HTMLVideoElement | null>
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  landmarkerRef: React.RefObject<PoseLandmarker | null>
  clock: MonotonicClock
}

export type SkeletonOverlay = {
  /** Begin drawing on every animation frame. Safe to call twice. */
  start: () => void
  /** Stop drawing. Leaves whatever was last painted on screen. */
  stop: () => void
  /** Wipe the canvas. */
  clear: () => void
}

/**
 * Draws the skeleton over the video while it plays.
 *
 * Only one thing may drive the model at a time, so callers that want exclusive
 * access (the analysis walk) must `stop()` this first.
 */
export function useSkeletonOverlay({
  videoRef,
  canvasRef,
  landmarkerRef,
  clock,
}: Options): SkeletonOverlay {
  const rafRef = useRef(0)

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
  }, [])

  const clear = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
  }, [canvasRef])

  const start = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    if (rafRef.current) return // already running

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const drawing = new DrawingUtils(ctx)

    const frame = () => {
      const landmarker = landmarkerRef.current

      // The model may still be downloading (9.4 MB). Keep the loop spinning
      // rather than giving up: a guard that abandons a *temporary* condition
      // means pressing play too early kills the skeleton for ever.
      if (landmarker && video.readyState >= 2 && video.videoWidth > 0) {
        // The pixel buffer must match the video's real size, not its CSS size.
        if (canvas.width !== video.videoWidth) {
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
        }

        const result = landmarker.detectForVideo(video, clock.timestampFor(video.currentTime))
        ctx.clearRect(0, 0, canvas.width, canvas.height)

        const points = result.landmarks[0]
        if (points) {
          drawing.drawConnectors(points, PoseLandmarker.POSE_CONNECTIONS, {
            color: SKELETON_COLOUR,
            lineWidth: 3,
          })
          drawing.drawLandmarks(points, { color: JOINT_COLOUR, radius: 4 })

          // Scale the labels off the frame height so a portrait phone clip
          // and a landscape one look the same on screen.
          const unit = canvas.height / 36
          drawJointNumbers(ctx, points, {
            radius: unit,
            font: `700 ${Math.round(unit * 1.15)}px Archivo, system-ui, sans-serif`,
            fill: JOINT_COLOUR,
            text: '#000000',
          })
        }
      }

      rafRef.current = requestAnimationFrame(frame)
    }

    frame()
  }, [videoRef, canvasRef, landmarkerRef, clock])

  useEffect(() => stop, [stop])

  return { start, stop, clear }
}
