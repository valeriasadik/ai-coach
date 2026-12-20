import { seekTo } from './video'
import type { ScaleInfo } from '../domain/units'
import {
  drawReplayFrame,
  drawScaleIntro,
  REPLAY_HEIGHT,
  REPLAY_WIDTH,
  type ReplayFrameInput,
} from './draw-replay'

const FPS = 30
/** The height-maths screen at the start of the shared video. */
const INTRO_SECONDS = 2.5

export type ExportInput = Omit<ReplayFrameInput, 'video' | 't' | 'videoWidth' | 'videoHeight'> & {
  video: HTMLVideoElement
  /** With both, the video opens on the "pixels into centimetres" screen. */
  heightCm?: number | null
  scaleInfo?: ScaleInfo | null
  onProgress: (share: number) => void
  signal?: AbortSignal
}

/**
 * Render the replay into an MP4, frame by frame.
 *
 * Offline rather than recording the screen: every frame is drawn at its exact
 * time, so a slow phone makes a slow export, never a choppy video. The encoder
 * library is loaded here only, so it costs nothing until someone exports.
 */
export async function exportReplay(input: ExportInput): Promise<Blob> {
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, QUALITY_HIGH, canEncodeVideo } =
    await import('mediabunny')

  if (!(await canEncodeVideo('avc', { width: REPLAY_WIDTH, height: REPLAY_HEIGHT }))) {
    throw new Error('This browser cannot encode video. Try Chrome or Edge, or a newer Safari.')
  }

  const video = input.video
  video.pause()
  await document.fonts.load(`800 64px Inter`).catch(() => undefined)

  const canvas = document.createElement('canvas')
  canvas.width = REPLAY_WIDTH
  canvas.height = REPLAY_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw the video frames.')

  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target: new BufferTarget(),
  })
  const source = new CanvasSource(canvas, { codec: 'avc', quality: QUALITY_HIGH })
  output.addVideoTrack(source, { frameRate: FPS })
  await output.start()

  const duration = video.duration
  const frameCount = Math.max(1, Math.floor(duration * FPS))
  const intro =
    input.scaleInfo && input.heightCm ? { scale: input.scaleInfo, heightCm: input.heightCm } : null
  const introFrames = intro ? Math.round(INTRO_SECONDS * FPS) : 0
  const totalFrames = introFrames + frameCount
  try {
    if (intro) {
      await seekTo(video, intro.scale.standingT)
      for (let i = 0; i < introFrames; i++) {
        drawScaleIntro(ctx, {
          video,
          videoWidth: video.videoWidth,
          videoHeight: video.videoHeight,
          exercise: input.review.profile.name,
          heightCm: intro.heightCm,
          scale: intro.scale,
        })
        await source.add(i / FPS, 1 / FPS)
        input.onProgress((i + 1) / totalFrames)
      }
    }
    for (let i = 0; i < frameCount; i++) {
      if (input.signal?.aborted) {
        await output.cancel()
        throw new DOMException('Export cancelled.', 'AbortError')
      }
      const t = i / FPS
      await seekTo(video, t)
      drawReplayFrame(ctx, {
        ...input,
        video,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        t,
      })
      await source.add((introFrames + i) / FPS, 1 / FPS)
      input.onProgress((introFrames + i + 1) / totalFrames)
    }
    await output.finalize()
  } catch (error) {
    if (output.state !== 'canceled' && output.state !== 'finalized') await output.cancel()
    throw error
  }

  const buffer = (output.target as InstanceType<typeof BufferTarget>).buffer
  if (!buffer) throw new Error('The video came out empty.')
  return new Blob([buffer], { type: 'video/mp4' })
}

/** The phone's share sheet when it can take a file, else a download. */
export async function shareOrDownload(
  blob: Blob,
  fileName: string,
): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], fileName, { type: blob.type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My set, analysed by AI Coach' })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared'
    }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}
