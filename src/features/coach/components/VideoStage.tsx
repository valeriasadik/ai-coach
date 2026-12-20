import { Icon } from '../../../shared/ui/icons'

type Props = {
  src: string | null
  videoRef: React.RefObject<HTMLVideoElement | null>
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  onChooseVideo: (event: React.ChangeEvent<HTMLInputElement>) => void
  onLoadedMetadata: () => void
  onPlay?: () => void
  onPause?: () => void
  disabled: boolean
}

/**
 * The video with the skeleton laid exactly on top of it. With no video
 * chosen, the frame itself is the file picker, so there is one target to aim
 * at instead of a video-shaped hole next to a small button.
 */
export function VideoStage({
  src,
  videoRef,
  canvasRef,
  onChooseVideo,
  onLoadedMetadata,
  onPlay,
  onPause,
  disabled,
}: Props) {
  if (!src) {
    return (
      <label className="flex min-h-72 cursor-pointer flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed border-line bg-surface px-8 py-10 text-center focus-within:border-accent hover:border-accent">
        <span className="flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Icon name="video" size={28} />
        </span>
        <strong className="text-section font-semibold">Load a video of your set</strong>
        <span className="max-w-note text-sm text-ink-soft">
          Filmed from the side, with your whole body in frame from start to finish.
        </span>
        <input
          type="file"
          accept="video/*"
          onChange={onChooseVideo}
          disabled={disabled}
          className="sr-only"
        />
      </label>
    )
  }

  return (
    <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-card bg-surface">
      {/* The height cap keeps a portrait phone clip from pushing the results off screen. */}
      <video
        ref={videoRef}
        src={src}
        controls
        playsInline
        onLoadedMetadata={onLoadedMetadata}
        onPlay={onPlay}
        onPause={onPause}
        onEnded={onPause}
        className="block max-h-[58dvh] w-auto max-w-full"
      />
      {/*
        The canvas is sized by CSS to match the video box, while its pixel
        buffer is set to the video's real resolution by the overlay hook.
        Clicks pass through to the video controls underneath.
      */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 size-full" />
    </div>
  )
}
