import { Icon } from '../../../shared/ui/icons'

type Props = {
  src: string | null
  videoRef: React.RefObject<HTMLVideoElement | null>
  onChooseVideo: (event: React.ChangeEvent<HTMLInputElement>) => void
  onLoadedMetadata: () => void
  disabled: boolean
}

/**
 * Before grading: the file picker, then a still preview of the chosen clip.
 *
 * No play button on purpose. Playing here used to run the model live, which
 * the replay now does better, and a clip that was never played can show a
 * blank frame. The preview jumps to a tenth of a second in, so a real frame
 * of the person is on screen.
 */
export function VideoStage({ src, videoRef, onChooseVideo, onLoadedMetadata, disabled }: Props) {
  const picker = (
    <input
      type="file"
      accept="video/*"
      onChange={onChooseVideo}
      disabled={disabled}
      className="sr-only"
    />
  )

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
        {picker}
      </label>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="mx-auto w-fit max-w-full overflow-hidden rounded-card bg-ground">
        <video
          ref={videoRef}
          src={src}
          muted
          playsInline
          preload="auto"
          aria-label="Preview of the chosen video"
          onLoadedMetadata={onLoadedMetadata}
          onLoadedData={(event) => {
            const video = event.currentTarget
            // Show a real frame rather than whatever the decoder has at 0.
            if (video.currentTime === 0) video.currentTime = Math.min(0.1, video.duration / 2)
          }}
          className="block max-h-[50dvh] w-auto max-w-full"
        />
      </div>
      <label className="cursor-pointer self-center rounded-control text-label font-medium text-accent underline focus-within:outline-2 focus-within:outline-accent">
        Choose another video
        {picker}
      </label>
    </div>
  )
}
