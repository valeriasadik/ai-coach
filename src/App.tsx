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
 * The timeout is a safety net: a seek that never completes would otherwise
 * freeze the whole analysis for ever.
 */
function seekTo(video: HTMLVideoElement, time: number, timeoutMs = 3000) {
  return new Promise<void>((resolve) => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      video.removeEventListener('seeked', finish)
      resolve()
    }
    video.addEventListener('seeked', finish, { once: true })
    setTimeout(finish, timeoutMs)
    video.currentTime = time
  })
}

export default function App() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [modelReady, setModelReady] = useState(false)
  const [videoReady, setVideoReady] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [samples, setSamples] = useState<FrameSample[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)

  // MediaPipe in VIDEO mode refuses a timestamp that is not greater than the
  // last one it saw, and throws if you give it one. Two things call the model:
  // the drawing loop while the video plays, and the analysis walk. Both go
  // through the clock below, which maps video time onto a stream that can
  // never move backwards - replaying or re-analysing just shifts the offset.
  const clockRef = useRef(0)
  const offsetRef = useRef(0)

  function timestampFor(videoTimeSeconds: number) {
    const raw = videoTimeSeconds * 1000
    if (raw + offsetRef.current <= clockRef.current) {
      offsetRef.current = clockRef.current - raw + 1
    }
    clockRef.current = raw + offsetRef.current
    return clockRef.current
  }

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

  function clearCanvas() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (videoUrl) URL.revokeObjectURL(videoUrl)

    // A new clip means everything about the old one is stale.
    stopLoop()
    clearCanvas()
    setSamples(null)
    setError(null)
    setProgress(null)
    setVideoReady(false)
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
    if (progress !== null) return // the analysis owns the model right now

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

        const result = landmarker.detectForVideo(video, timestampFor(video.currentTime))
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

    // A clip whose metadata has not loaded has a duration of NaN, and the
    // loop below would simply never run.
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      setError('The video is still loading. Try again in a second.')
      return
    }

    // The drawing loop also calls the model. Stop it so only one caller
    // feeds the timestamp stream, and wipe the skeleton it left behind.
    stopLoop()
    video.pause()
    clearCanvas()

    const STEP = 0.1 // seconds between samples -> ~10 samples per second
    const collected: FrameSample[] = []

    setError(null)
    setSamples(null)
    setProgress(0)

    try {
      for (let t = 0; t < video.duration - 0.05; t += STEP) {
        await seekTo(video, t)

        const result = landmarker.detectForVideo(video, timestampFor(t))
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

      setSamples(collected)
      console.log('samples:', collected)
    } catch (err) {
      // Without this the button stays stuck on "Analysing..." for ever.
      console.error(err)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setProgress(null)
    }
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

  const busy = progress !== null

  return (
    <main style={{ padding: 24, fontFamily: 'system-ui', maxWidth: 640 }}>
      <h1>AI Coach</h1>
      <p>Pick a side-view video of a squat.</p>

      <input type="file" accept="video/*" onChange={handleFileChange} disabled={busy} />

      {videoUrl && (
        <>
          <div style={{ position: 'relative', marginTop: 16 }}>
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              onLoadedMetadata={() => setVideoReady(true)}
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
            disabled={!modelReady || !videoReady || busy}
            style={{ marginTop: 12 }}
          >
            {busy
              ? 'Analysing... ' + Math.round((progress ?? 0) * 100) + '%'
              : !modelReady
                ? 'Loading model...'
                : !videoReady
                  ? 'Loading video...'
                  : 'Analyse the whole video'}
          </button>

          {error && (
            <p style={{ marginTop: 12, color: '#b00020' }}>
              <strong>Error:</strong> {error}
            </p>
          )}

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
