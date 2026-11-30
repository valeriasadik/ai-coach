import { useCallback, useRef, useState } from 'react'
import { AnalysisPanel } from './components/AnalysisPanel'
import { VideoStage } from './components/VideoStage'
import { usePoseLandmarker } from './hooks/usePoseLandmarker'
import { useSkeletonOverlay } from './hooks/useSkeletonOverlay'
import { useVideoAnalysis } from './hooks/useVideoAnalysis'

export default function App() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [videoReady, setVideoReady] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const { landmarkerRef, ready: modelReady, error: modelError, clock } = usePoseLandmarker()

  const overlay = useSkeletonOverlay({ videoRef, canvasRef, landmarkerRef, clock })

  // The analysis needs the model to itself, so it stops the overlay and wipes
  // the skeleton the overlay left behind before it starts walking the clip.
  const prepareForAnalysis = useCallback(() => {
    overlay.stop()
    overlay.clear()
  }, [overlay])

  const analysis = useVideoAnalysis({
    videoRef,
    landmarkerRef,
    clock,
    prepare: prepareForAnalysis,
  })

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    // Everything about the previous clip is now stale.
    if (videoUrl) URL.revokeObjectURL(videoUrl)
    overlay.stop()
    overlay.clear()
    analysis.reset()
    setVideoReady(false)
    setVideoUrl(URL.createObjectURL(file))
  }

  return (
    <main style={{ padding: 24, fontFamily: 'system-ui', maxWidth: 640 }}>
      <h1>AI Coach</h1>
      <p>Pick a side-view video of a squat.</p>

      <input
        type="file"
        accept="video/*"
        onChange={handleFileChange}
        disabled={analysis.isRunning}
      />

      {modelError && (
        <p style={{ marginTop: 12, color: '#b00020' }}>
          <strong>Could not load the pose model:</strong> {modelError}
        </p>
      )}

      {videoUrl && (
        <>
          <VideoStage
            src={videoUrl}
            videoRef={videoRef}
            canvasRef={canvasRef}
            onLoadedMetadata={() => setVideoReady(true)}
            onPlay={overlay.start}
            onPause={overlay.stop}
          />

          <AnalysisPanel
            onAnalyse={analysis.analyse}
            modelReady={modelReady}
            videoReady={videoReady}
            progress={analysis.progress}
            samples={analysis.samples}
            error={analysis.error}
          />
        </>
      )}
    </main>
  )
}
