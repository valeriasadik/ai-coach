import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { Button } from '../../shared/ui/Button'
import { Icon } from '../../shared/ui/icons'
import { Meter } from '../../shared/ui/Meter'
import { Notice } from '../../shared/ui/Notice'
import { Segmented } from '../../shared/ui/Segmented'
import { Tag } from '../../shared/ui/Tag'
import { AnalysisPanel } from './components/AnalysisPanel'
import { FilmingTips } from './components/FilmingTips'
import { HeightSetting } from './components/HeightSetting'
import { ReplayStage } from './components/ReplayStage'
import { Step } from './components/StepsCard'
import { VideoStage } from './components/VideoStage'
import { samplesOfSet } from './domain/review'
import { inWindow } from './domain/set-window'
import { measureScale } from './domain/units'
import { usePoseLandmarker, type ModelState } from './hooks/usePoseLandmarker'
import { useHeight } from './hooks/useHeight'
import { useVideoAnalysis, type Accuracy, type LiveFrame } from './hooks/useVideoAnalysis'
import { drawReplayFrame, REPLAY_HEIGHT, REPLAY_WIDTH } from './media/draw-replay'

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

const ACCURACY_OPTIONS = [
  { value: 'best', label: 'Best' },
  { value: 'faster', label: 'Faster' },
] as const

const EXERCISE_OPTIONS = [{ value: 'squat', label: 'Squat' }] as const

/** Null in production, so the build drops the button and everything only it needs. */
const SaveClipButton = import.meta.env.DEV
  ? lazy(() => import('./calibration/SaveClipButton'))
  : null

function gradeLabel(modelState: ModelState, videoReady: boolean): string {
  if (modelState === 'loading') return 'Loading the model'
  if (modelState === 'failed') return 'Model unavailable'
  if (!videoReady) return 'Loading the video'
  return 'Grade my reps'
}

/**
 * The coach, in the reel's order: choose the exercise, give your height,
 * choose the video, grade. While it grades you watch it work; when it ends
 * the replay plays on its own.
 */
export default function CoachPage() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [videoName, setVideoName] = useState('')
  const [videoReady, setVideoReady] = useState(false)
  const [accuracy, setAccuracy] = useState<Accuracy>('best')
  const [heightCm, setHeightCm] = useHeight()

  const videoRef = useRef<HTMLVideoElement>(null)
  const liveCanvasRef = useRef<HTMLCanvasElement>(null)
  const [liveLabel, setLiveLabel] = useState('')

  const { landmarkerRef, state: modelState, error: modelError, load, clock } = usePoseLandmarker()
  const analysis = useVideoAnalysis({ videoRef, landmarkerRef, clock })

  const graded = analysis.review !== null && analysis.samples !== null && analysis.frames !== null
  const hasReps = graded && (analysis.review?.analysis.reps.length ?? 0) > 0
  const busy = analysis.isRunning

  /** Draws each analysed frame as it comes: the analysis you can watch. */
  const drawLive = useCallback(
    (live: LiveFrame) => {
      // The element the analysis just moved to this frame, not whatever the ref holds now.
      const video = live.video
      const ctx = liveCanvasRef.current?.getContext('2d')
      if (!video || !ctx) return
      const scale = heightCm
        ? measureScale(inWindow(live.frames, live.review.window), heightCm, live.review.leg)
        : null
      drawReplayFrame(ctx, {
        video,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        t: live.t,
        review: live.review,
        frames: live.frames,
        samples: live.samples,
        setSamples: samplesOfSet(live.samples, null),
        scale: scale?.cmPerFrameHeight ?? null,
        duration: video.duration,
        banner: `Analysing · frame ${live.index.toLocaleString('en')} of ${live.total.toLocaleString('en')}`,
      })
      if (live.index % 10 === 0 || live.index === live.total) {
        setLiveLabel(
          scale && heightCm
            ? `${heightCm} cm is ${Math.round((scale.floorY - scale.headY) * video.videoHeight)} px in your video`
            : '33 points tracked on every frame',
        )
      }
    },
    [heightCm],
  )

  function clearVideo() {
    if (videoUrl) URL.revokeObjectURL(videoUrl)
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
    setVideoName(file.name)

    // Only now is the download worth making: someone has committed a video.
    void load()
  }

  const status = modelStatus(modelState)
  const showSteps = !busy && !graded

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

      {showSteps && (
        <>
          <p className="m-0 text-ink-soft">
            Film a set, and the coach measures every rep, scores it and tells you one thing to work
            on.
          </p>
          {/*
            Not a slogan: pose detection runs in the browser and the video is read
            from a local object URL, so no footage is ever uploaded.
          */}
          <p className="m-0 flex items-center gap-2 text-label font-medium text-accent">
            <Icon name="video" size={18} />
            Your video never leaves this device
          </p>

          <Step number={1} title="Exercise">
            <Segmented
              label="Exercise"
              options={EXERCISE_OPTIONS}
              value="squat"
              onChange={() => {}}
            />
            <p className="m-0 mt-2 text-caption text-ink-soft">Deadlift is next.</p>
          </Step>

          <Step number={2} title="Your height">
            <HeightSetting height={heightCm} onChange={setHeightCm} />
          </Step>
        </>
      )}

      {/*
        The one video element, rendered in the same place in every phase so
        React never replaces it. A second element here once meant the analysis
        read one video while the live canvas drew another, frozen on its first
        frame. While grading and after, it is moved out of sight and the
        canvas shows it instead.
      */}
      <div
        className={
          showSteps
            ? undefined
            : 'pointer-events-none fixed top-0 left-0 size-px overflow-hidden opacity-0'
        }
      >
        <Step number={3} title="Your video">
          {showSteps && (
            <div className="mb-4">
              <FilmingTips folded={videoUrl !== null} />
            </div>
          )}
          <VideoStage
            src={videoUrl}
            videoRef={videoRef}
            onChooseVideo={handleFileChange}
            onLoadedMetadata={() => setVideoReady(true)}
            disabled={busy}
          />
          {showSteps && videoUrl && (
            <div className="mt-4 flex flex-col gap-2">
              <Segmented
                label="Accuracy"
                options={ACCURACY_OPTIONS}
                value={accuracy}
                onChange={setAccuracy}
              />
              <p className="m-0 text-caption text-ink-soft">
                {accuracy === 'best'
                  ? 'Every frame, 30 a second. Smoothest replay, takes longer.'
                  : 'One frame in three. About three times quicker.'}
              </p>
            </div>
          )}
        </Step>
      </div>

      {showSteps && videoUrl && (
        <Button
          variant="primary"
          fullWidth
          disabled={modelState !== 'ready' || !videoReady}
          onClick={() => void analysis.analyse({ accuracy, onFrame: drawLive })}
        >
          {gradeLabel(modelState, videoReady)}
        </Button>
      )}

      {busy && (
        <section aria-label="Analysing your set" className="flex flex-col gap-3">
          <canvas
            ref={liveCanvasRef}
            width={REPLAY_WIDTH}
            height={REPLAY_HEIGHT}
            role="img"
            aria-label="Each frame of your set as it is analysed"
            className="mx-auto block h-auto max-h-[78dvh] w-auto max-w-full rounded-card"
          />
          <Meter label="Analysis progress" value={analysis.progress ?? 0} />
          <p className="m-0 text-center text-caption text-ink-soft" aria-live="polite">
            {liveLabel || 'Starting…'}
          </p>
        </section>
      )}

      {modelError && (
        <Notice>Could not load the pose model: {modelError}. Reload and try again.</Notice>
      )}
      {analysis.error && (
        <Notice>Analysis halted: {analysis.error}. Reload and run it again.</Notice>
      )}

      {graded && analysis.review && analysis.samples && analysis.frames && (
        <>
          {hasReps ? (
            <ReplayStage
              videoRef={videoRef}
              review={analysis.review}
              samples={analysis.samples}
              frames={analysis.frames}
              heightCm={heightCm}
              autoPlay
            />
          ) : (
            <Notice variant="info">
              {analysis.review.analysis.advice ??
                'No repetitions found. Make sure the whole set is in the clip.'}
            </Notice>
          )}
          <Button fullWidth onClick={clearVideo}>
            Grade another video
          </Button>
          {SaveClipButton && analysis.capture && (
            <Suspense>
              <SaveClipButton
                fileName={videoName}
                heightCm={heightCm}
                frames={analysis.frames}
                review={analysis.review}
                {...analysis.capture}
              />
            </Suspense>
          )}
          {hasReps && analysis.analysis && (
            <AnalysisPanel
              analysis={analysis.analysis}
              review={analysis.review}
              samples={analysis.samples}
            />
          )}
        </>
      )}
    </main>
  )
}
