import { useEffect, useRef, useState } from 'react'
import { DrawingUtils, FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Landmark, NormalizedLandmark } from '@mediapipe/tasks-vision'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'

/** One analysed frame. An array of these is the whole product. */
type FrameSample = {
  t: number // seconds into the video
  hipY: number // 0-1, fraction of frame height. BIGGER = LOWER on screen
  kneeAngle: number // degrees, measured in 3D world space
  confidence: number // how well we can see the leg we measured
}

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

/** Angle at point b, formed by a-b-c, in degrees. Feed it worldLandmarks. */
function angle(a: Landmark, b: Landmark, c: Landmark) {
  const v1 = { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
  const v2 = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z }
  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z
  const m1 = Math.hypot(v1.x, v1.y, v1.z)
  const m2 = Math.hypot(v2.x, v2.y, v2.z)
  return (Math.acos(dot / (m1 * m2)) * 180) / Math.PI
}

/**
 * Setting currentTime does NOT make the frame appear immediately. Without
 * waiting for 'seeked' you analyse whatever frame was showing before.
 */
function seekTo(video: HTMLVideoElement, time: number) {
  return new Promise<void>((resolve) => {
    video.addEventListener('seeked', () => resolve(), { once: true })
    video.currentTime = time
  })
}

export default function App() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [modelReady, setModelReady] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [samples, setSamples] = useState<FrameSample[] | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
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
    setSamples(null)
    setVideoUrl(URL.createObjectURL(file))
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

  /** Walk the whole clip and turn it into numbers. */
  async function analyseWholeVideo() {
    const video = videoRef.current
    const landmarker = landmarkerRef.current
    if (!video || !landmarker) return
    if (progress !== null) return // already running

    // The draw loop also calls detectForVideo, with wall-clock timestamps.
    // Two callers interleaving different clocks breaks the model's tracking,
    // so the loop has to stop before we walk the video deliberately.
    stopLoop()
    video.pause()

    const STEP = 0.1 // seconds between samples -> ~10 samples per second
    const collected: FrameSample[] = []

    setProgress(0)

    for (let t = 0; t < video.duration - 0.05; t += STEP) {
      await seekTo(video, t)

      // The VIDEO's own timestamp, not performance.now(). Still always
      // increasing, because we walk forwards, but now it means something.
      const result = landmarker.detectForVideo(video, t * 1000)
      const points = result.landmarks[0]
      const world = result.worldLandmarks[0]

      if (points && world) {
        const side = nearSide(points)
        collected.push({
          t: Number(t.toFixed(2)),
          hipY: points[side.hip].y,
          kneeAngle: angle(world[side.hip], world[side.knee], world[side.ankle]),
          confidence: side.confidence,
        })
      }

      setProgress(t / video.duration)
    }

    setProgress(null)
    setSamples(collected)
    console.log('samples:', collected)
  }

  const summary =
    samples && samples.length
      ? {
          count: samples.length,
          minKnee: Math.min(...samples.map((s) => s.kneeAngle)),
          maxKnee: Math.max(...samples.map((s) => s.kneeAngle)),
          avgConfidence: samples.reduce((sum, s) => sum + s.confidence, 0) / samples.length,
        }
      : null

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

          <button
            onClick={analyseWholeVideo}
            disabled={!modelReady || progress !== null}
            style={{ marginTop: 12 }}
          >
            {progress !== null
              ? 'Analysing... ' + Math.round(progress * 100) + '%'
              : modelReady
                ? 'Analyse the whole video'
                : 'Loading model...'}
          </button>

          {summary && (
            <section style={{ marginTop: 16, fontVariantNumeric: 'tabular-nums' }}>
              <p>
                <strong>{summary.count}</strong> samples, knee{' '}
                <strong>{summary.minKnee.toFixed(1)}</strong>&deg; to{' '}
                <strong>{summary.maxKnee.toFixed(1)}</strong>&deg;, confidence{' '}
                <strong>{summary.avgConfidence.toFixed(3)}</strong>
              </p>
            </section>
          )}
        </>
      )}
    </main>
  )
}
