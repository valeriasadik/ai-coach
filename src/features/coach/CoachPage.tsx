import { useCallback, useRef, useState } from 'react'
import { Icon } from '../../shared/ui/icons'
import { Notice } from '../../shared/ui/Notice'
import { Tag } from '../../shared/ui/Tag'
import { AnalysisPanel } from './components/AnalysisPanel'
import { FilmingTips } from './components/FilmingTips'
import { HeightSetting } from './components/HeightSetting'
import { ReplayStage } from './components/ReplayStage'
import { VideoStage } from './components/VideoStage'
import { usePoseLandmarker, type ModelState } from './hooks/usePoseLandmarker'
import { useHeight } from './hooks/useHeight'
import { useSkeletonOverlay } from './hooks/useSkeletonOverlay'
import { useVideoAnalysis } from './hooks/useVideoAnalysis'

/**
 * Nothing is said about the model until it is actually being fetched. Before
 * a video is picked there is nothing to report, and a status tag with nothing
 * to say is noise.
 */
function modelStatus(state: ModelState): string | null {
  switch (state) {
    case 'idle':
      return null
    case 'loading':
      return 'Loading pose model'
    case 'ready':
      return 'Pose model ready'
    case 'failed':
      return 'Pose model unavailable'
  }
}

export default function CoachPage() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [videoReady, setVideoReady] = useState(false)

  const [heightCm, setHeightCm] = useHeight()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const { landmarkerRef, state: modelState, error: modelError, load, clock } = usePoseLandmarker()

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

  const replayReady = analysis.review !== null && analysis.review.analysis.reps.length > 0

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

    // Only now is the download worth making: someone has committed a video.
    void load()
  }

  const status = modelStatus(modelState)

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 px-6 pt-8 pb-10 sm:pt-10">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="m-0 text-label font-medium text-ink-soft">Squat analysis</p>
          <h1 className="m-0 text-title font-bold tracking-title">Coach</h1>
        </div>
        {status && (
          <span className="mt-1">
            <Tag variant={modelState === 'ready' ? 'accent' : 'neutral'}>{status}</Tag>
          </span>
        )}
      </header>

      <p className="m-0 text-ink-soft">
        Record a set of squats and this measures every rep, so you can see which ones changed.
      </p>

      {/*
        Not a slogan: pose detection runs in the browser and the video is read
        from a local object URL, so no footage is ever uploaded.
      */}
      <p className="m-0 flex items-center gap-2 text-label font-medium text-accent">
        <Icon name="video" size={18} />
        Your video never leaves this device
      </p>

      {/*
        After the analysis the replay takes over: the same video element keeps
        decoding frames for it, out of sight, and the live model overlay stays
        off because the replay already has every pose.
      */}
      <div
        className={
          replayReady
            ? 'pointer-events-none fixed top-0 left-0 size-px overflow-hidden opacity-0'
            : undefined
        }
      >
        <VideoStage
          src={videoUrl}
          videoRef={videoRef}
          canvasRef={canvasRef}
          onChooseVideo={handleFileChange}
          onLoadedMetadata={() => setVideoReady(true)}
          onPlay={replayReady ? undefined : overlay.start}
          onPause={overlay.stop}
          disabled={analysis.isRunning}
        />
      </div>

      {replayReady && analysis.review && analysis.samples && analysis.frames && (
        <>
          <HeightSetting height={heightCm} onChange={setHeightCm} />
          <ReplayStage
            videoRef={videoRef}
            review={analysis.review}
            samples={analysis.samples}
            frames={analysis.frames}
            heightCm={heightCm}
          />
        </>
      )}

      {!videoUrl && <FilmingTips />}

      {modelError && (
        <Notice>Could not load the pose model: {modelError}. Reload and try again.</Notice>
      )}

      {videoUrl && (
        <AnalysisPanel
          onAnalyse={analysis.analyse}
          onChangeVideo={clearVideo}
          modelReady={modelState === 'ready'}
          videoReady={videoReady}
          progress={analysis.progress}
          analysis={analysis.analysis}
          review={analysis.review}
          samples={analysis.samples}
          error={analysis.error}
        />
      )}
    </main>
  )
}
