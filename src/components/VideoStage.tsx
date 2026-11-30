type Props = {
  src: string
  videoRef: React.RefObject<HTMLVideoElement | null>
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  onLoadedMetadata: () => void
  onPlay: () => void
  onPause: () => void
}

/**
 * The video with the skeleton canvas laid exactly on top of it.
 *
 * The canvas is sized by CSS to match the video box, while its pixel buffer is
 * set to the video's real resolution by the overlay hook. Those are two
 * different things and they have to be set in two different places.
 */
export function VideoStage({
  src,
  videoRef,
  canvasRef,
  onLoadedMetadata,
  onPlay,
  onPause,
}: Props) {
  return (
    <div style={{ position: 'relative', marginTop: 16 }}>
      <video
        ref={videoRef}
        src={src}
        controls
        playsInline
        onLoadedMetadata={onLoadedMetadata}
        onPlay={onPlay}
        onPause={onPause}
        onEnded={onPause}
        style={{ width: '100%', display: 'block', background: '#000' }}
      />
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          // Let clicks reach the video controls underneath. Without this,
          // play and pause stop working and it looks like a React bug.
          pointerEvents: 'none',
        }}
      />
    </div>
  )
}
