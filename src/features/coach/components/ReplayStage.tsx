import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../shared/ui/Button'
import { Meter } from '../../../shared/ui/Meter'
import { Notice } from '../../../shared/ui/Notice'
import { samplesOfSet, type SetReview } from '../domain/review'
import { inWindow } from '../domain/set-window'
import type { FrameSample, FramingFrame } from '../domain/types'
import { measureScale } from '../domain/units'
import { drawReplayFrame, REPLAY_HEIGHT, REPLAY_WIDTH } from '../media/draw-replay'
import { exportReplay, shareOrDownload } from '../media/export-replay'

type Props = {
  videoRef: React.RefObject<HTMLVideoElement | null>
  review: SetReview
  samples: readonly FrameSample[]
  frames: readonly FramingFrame[]
  heightCm: number | null
  /** Start playing as soon as the first frame is drawn: the analysis just ended. */
  autoPlay?: boolean
}

type ExportState =
  | { kind: 'idle' }
  | { kind: 'running'; progress: number }
  | { kind: 'done'; how: 'shared' | 'downloaded' }
  | { kind: 'failed'; message: string }

function clock(seconds: number): string {
  const s = Math.max(0, seconds)
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

/**
 * The set played back at normal speed with the skeleton and a live trainer
 * panel, drawn on one canvas. The same drawing function renders the exported
 * MP4, so what you see here is what you share.
 */
export function ReplayStage({
  videoRef,
  review,
  samples,
  frames,
  heightCm,
  autoPlay = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [exporting, setExporting] = useState<ExportState>({ kind: 'idle' })

  const scaleInfo = useMemo(
    () => (heightCm ? measureScale(inWindow(frames, review.window), heightCm, review.leg) : null),
    [frames, heightCm, review],
  )
  const scale = scaleInfo?.cmPerFrameHeight ?? null
  const setSamples = useMemo(() => samplesOfSet(samples, review.window), [samples, review])
  const [duration, setDuration] = useState(0)

  const draw = useCallback(() => {
    const video = videoRef.current
    const ctx = canvasRef.current?.getContext('2d')
    if (!video || !ctx || !video.videoWidth) return
    drawReplayFrame(ctx, {
      video,
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
      t: video.currentTime,
      review,
      frames,
      samples,
      setSamples,
      scale,
    })
    setTime(video.currentTime)
  }, [videoRef, review, frames, samples, setSamples, scale])

  const stopLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
  }, [])

  // The loop reads the latest draw through a ref, so it never restarts on re-render.
  const drawRef = useRef(draw)
  useEffect(() => {
    drawRef.current = draw
  }, [draw])

  const startLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    const tick = () => {
      drawRef.current()
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  // Show the first frame, and redraw whenever the video jumps (scrubbing, export end).
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const onSeeked = () => draw()
    const onEnded = () => {
      stopLoop()
      setPlaying(false)
      draw()
    }
    video.addEventListener('seeked', onSeeked)
    video.addEventListener('ended', onEnded)
    setDuration(Number.isFinite(video.duration) ? video.duration : 0)
    video.currentTime = 0
    return () => {
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('ended', onEnded)
      stopLoop()
    }
  }, [videoRef, draw, stopLoop])

  async function togglePlay() {
    const video = videoRef.current
    if (!video) return
    if (playing) {
      video.pause()
      stopLoop()
      setPlaying(false)
      draw()
      return
    }
    if (video.ended || video.currentTime >= video.duration - 0.05) video.currentTime = 0
    video.muted = true
    await video.play()
    setPlaying(true)
    startLoop()
  }

  const togglePlayRef = useRef(togglePlay)
  useEffect(() => {
    togglePlayRef.current = togglePlay
  })

  // Straight from analysis to the replay, like the reel: no extra tap.
  const autoPlayed = useRef(false)
  useEffect(() => {
    if (!autoPlay || autoPlayed.current) return
    autoPlayed.current = true
    const timer = setTimeout(() => void togglePlayRef.current(), 300)
    return () => clearTimeout(timer)
  }, [autoPlay])

  function scrub(seconds: number) {
    const video = videoRef.current
    if (!video) return
    video.currentTime = seconds
  }

  async function runExport() {
    const video = videoRef.current
    if (!video) return
    video.pause()
    stopLoop()
    setPlaying(false)
    const controller = new AbortController()
    abortRef.current = controller
    setExporting({ kind: 'running', progress: 0 })
    try {
      const blob = await exportReplay({
        video,
        review,
        frames,
        samples,
        setSamples,
        scale,
        heightCm,
        scaleInfo,
        signal: controller.signal,
        onProgress: (progress) => setExporting({ kind: 'running', progress }),
      })
      const day = new Date().toISOString().slice(0, 10)
      const how = await shareOrDownload(blob, `ai-coach-${review.profile.id}-${day}.mp4`)
      setExporting({ kind: 'done', how })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError')
        setExporting({ kind: 'idle' })
      else
        setExporting({
          kind: 'failed',
          message: error instanceof Error ? error.message : String(error),
        })
    } finally {
      abortRef.current = null
      video.currentTime = 0
    }
  }

  const busy = exporting.kind === 'running'

  return (
    <section aria-label="Replay" className="flex flex-col gap-3">
      <canvas
        ref={canvasRef}
        width={REPLAY_WIDTH}
        height={REPLAY_HEIGHT}
        role="img"
        aria-label="Your set replayed with the skeleton, rep scores and a live trainer panel"
        className="mx-auto block h-auto max-h-[78dvh] w-auto max-w-full rounded-card"
      />

      <div className="flex items-center gap-3">
        <Button variant="primary" onClick={togglePlay} disabled={busy} className="min-w-28">
          {playing ? 'Pause' : 'Play'}
        </Button>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.05}
          value={time}
          disabled={busy}
          onChange={(event) => scrub(Number(event.target.value))}
          aria-label="Position in the replay"
          className="h-11 flex-1 accent-(--color-accent)"
        />
        <span className="w-20 text-right text-caption text-ink-soft tabular-nums">
          {clock(time)} / {clock(duration)}
        </span>
      </div>

      {busy ? (
        <div className="flex flex-col gap-2">
          <Meter label="Export progress" value={exporting.progress} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-caption text-ink-soft">
              Making your video… {Math.round(exporting.progress * 100)}%
            </span>
            <Button compact onClick={() => abortRef.current?.abort()}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button fullWidth onClick={runExport}>
          Export video to share
        </Button>
      )}

      {exporting.kind === 'done' && (
        <p className="m-0 text-center text-caption text-ink-soft">
          {exporting.how === 'shared' ? 'Video ready.' : 'Video saved to your downloads.'} Made on
          this device; nothing was uploaded.
        </p>
      )}
      {exporting.kind === 'failed' && <Notice>{exporting.message}</Notice>}
    </section>
  )
}
