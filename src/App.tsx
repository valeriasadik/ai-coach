import { useCallback, useRef, useState } from 'react'
import { AnalysisPanel } from './components/AnalysisPanel'
import { VideoStage } from './components/VideoStage'
import { usePoseLandmarker } from './hooks/usePoseLandmarker'
import { useSkeletonOverlay } from './hooks/useSkeletonOverlay'
import { useVideoAnalysis } from './hooks/useVideoAnalysis'

function modelStatus(ready: boolean, failed: boolean) {
  if (failed) return { state: 'failed', label: 'pose model unavailable' }
  if (ready) return { state: 'ready', label: 'pose model loaded, running on this device' }
  return { state: 'loading', label: 'loading pose model...' }
}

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

  function clearVideo() {
    if (videoUrl) URL.revokeObjectURL(videoUrl)
    overlay.stop()
    overlay.clear()
    analysis.reset()
    setVideoReady(false)
    setVideoUrl(null)
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    // Everything about the previous clip is now stale.
    clearVideo()
    setVideoUrl(URL.createObjectURL(file))
  }

  const status = modelStatus(modelReady, modelError !== null)

  return (
    <main className="app">
      <header className="masthead">
        <h1>AI Coach</h1>
        <p className="status" data-state={status.state}>
          {status.label}
        </p>
      </header>

      <p className="lede">
        Record a set of squats and this measures every rep, so you can see which ones changed.
      </p>

      {/*
        This is not a slogan. Pose detection runs in the browser and the video
        is read from a local object URL, so no footage is ever uploaded.
      */}
      <p className="pledge">No footage leaves this device</p>

      <VideoStage
        src={videoUrl}
        videoRef={videoRef}
        canvasRef={canvasRef}
        onChooseVideo={handleFileChange}
        onLoadedMetadata={() => setVideoReady(true)}
        onPlay={overlay.start}
        onPause={overlay.stop}
        disabled={analysis.isRunning}
      />

      {videoUrl && (
        <AnalysisPanel
          onAnalyse={analysis.analyse}
          onChangeVideo={clearVideo}
          modelReady={modelReady}
          videoReady={videoReady}
          progress={analysis.progress}
          samples={analysis.samples}
          error={analysis.error}
        />
      )}
    </main>
  )
}
