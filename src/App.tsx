import { useEffect, useRef, useState } from 'react'
import { DrawingUtils, FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'

/**
 * The camera only ever sees one side of the body properly; the far leg is
 * guessed and its coordinates are unreliable. Pick the side facing the camera
 * by confidence, never by name - a mirrored (selfie) video swaps left and right,
 * but it cannot change which leg is nearest the lens.
 */
function nearSide(points: NormalizedLandmark[]) {
  const left = (points[23].visibility + points[25].visibility + points[27].visibility) / 3
  const right = (points[24].visibility + points[26].visibility + points[28].visibility) / 3

  return right > left
    ? { hip: 24, knee: 26, ankle: 28, confidence: right }
    : { hip: 23, knee: 25, ankle: 27, confidence: left }
}

export default function App() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [modelReady, setModelReady] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)

  // The canvas we draw the skeleton on, and the handle of the running loop.
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)

  // Loading the model is a side effect: it talks to the outside world.
  // [] means "once, after the first render".
  useEffect(() => {
    let cancelled = false

    async function loadModel() {
      const fileset = await FilesetResolver.forVisionTasks('/wasm')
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
      setModelReady(true)
    }

    loadModel()

    // StrictMode runs this effect twice in dev, so undoing it is not optional.
    return () => {
      cancelled = true
      stopLoop()
      landmarkerRef.current?.close()
      landmarkerRef.current = null
    }
  }, [])

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (videoUrl) URL.revokeObjectURL(videoUrl)
    setVideoUrl(URL.createObjectURL(file))
  }

  function analyseCurrentFrame() {
    const video = videoRef.current
    const landmarker = landmarkerRef.current
    if (!video || !landmarker) return
    if (video.readyState < 2) return // no frame decoded yet

    const result = landmarker.detectForVideo(video, performance.now())
    const points = result.landmarks[0]

    if (!points) {
      console.log('No person found in this frame.')
      return
    }

    const side = nearSide(points)
    console.log('points:', points.length, '| near-side confidence:', side.confidence.toFixed(3))
    console.log('knee :', points[side.knee])
    console.log('hip  :', points[side.hip])
    console.log('ankle:', points[side.ankle])
  }

  function stopLoop() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
  }

  function startLoop() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const drawing = new DrawingUtils(ctx)

    const frame = () => {
      const landmarker = landmarkerRef.current

      // The model may still be downloading. Keep looping instead of giving up,
      // otherwise pressing play too early kills the skeleton forever.
      if (landmarker && video.readyState >= 2 && video.videoWidth > 0) {
        // The canvas must match the video's real pixel size, not its CSS size.
        if (canvas.width !== video.videoWidth) {
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
        }

        const result = landmarker.detectForVideo(video, performance.now())
        ctx.clearRect(0, 0, canvas.width, canvas.height)

        const points = result.landmarks[0]
        if (points) {
          drawing.drawConnectors(points, PoseLandmarker.POSE_CONNECTIONS, {
            color: '#ffffff',
            lineWidth: 3,
          })
          drawing.drawLandmarks(points, { color: '#00e5ff', radius: 4 })
        }
      }
      rafRef.current = requestAnimationFrame(frame)
    }

    frame()
  }

  return (
    <main style={{ padding: 24, fontFamily: 'system-ui', maxWidth: 640 }}>
      <h1>AI Coach</h1>
      <p>Pick a side-view video of a squat.</p>

      <input type="file" accept="video/*" onChange={handleFileChange} />

      {videoUrl && (
        <>
          <div style={{ position: 'relative', marginTop: 16 }}>
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              onPlay={startLoop}
              onPause={stopLoop}
              onEnded={stopLoop}
              style={{ width: '100%', display: 'block', background: '#000' }}
            />
            <canvas
              ref={canvasRef}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
              }}
            />
          </div>

          <button onClick={analyseCurrentFrame} disabled={!modelReady} style={{ marginTop: 12 }}>
            {modelReady ? 'Analyse this frame' : 'Loading model…'}
          </button>
        </>
      )}
    </main>
  )
}
