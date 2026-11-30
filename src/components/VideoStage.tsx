type Props = {
  src: string | null
  videoRef: React.RefObject<HTMLVideoElement | null>
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  onChooseVideo: (event: React.ChangeEvent<HTMLInputElement>) => void
  onLoadedMetadata: () => void
  onPlay: () => void
  onPause: () => void
  disabled: boolean
}

/**
 * The only dark area on the page: the video with the skeleton laid exactly on
 * top of it.
 *
 * With no video chosen, the window itself is the file picker, so there is one
 * target to aim at instead of a video-shaped hole next to a file button.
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
      <label className="stage stage-empty">
        <strong>Choose a video of your set</strong>
        <span>Filmed from the side, with your whole body in frame from start to finish.</span>
        <input type="file" accept="video/*" onChange={onChooseVideo} disabled={disabled} />
      </label>
    )
  }

  return (
    <div className="stage">
      <video
        ref={videoRef}
        src={src}
        controls
        playsInline
        onLoadedMetadata={onLoadedMetadata}
        onPlay={onPlay}
        onPause={onPause}
        onEnded={onPause}
      />
      {/*
        The canvas is sized by CSS to match the video box, while its pixel
        buffer is set to the video's real resolution by the overlay hook.
        Two different things, set in two different places.
      */}
      <canvas ref={canvasRef} />
    </div>
  )
}
