import type { FrameSample } from '../types'

/**
 * Below this, the joints we measured were guessed rather than seen, and the
 * numbers are not worth showing without saying so.
 */
const TRUSTWORTHY_CONFIDENCE = 0.5

type Props = {
  onAnalyse: () => void
  onChangeVideo: () => void
  modelReady: boolean
  videoReady: boolean
  progress: number | null
  samples: FrameSample[] | null
  error: string | null
}

function buttonLabel(modelReady: boolean, videoReady: boolean, progress: number | null): string {
  if (progress !== null) return `Analysing ${Math.round(progress * 100)}%`
  if (!modelReady) return 'Loading the model'
  if (!videoReady) return 'Loading the video'
  return 'Analyse this video'
}

function summarise(samples: FrameSample[]) {
  const angles = samples.map((s) => s.kneeAngle)
  const confidences = samples.map((s) => s.confidence)

  return {
    count: samples.length,
    deepestKnee: Math.min(...angles),
    confidence: confidences.reduce((sum, c) => sum + c, 0) / confidences.length,
  }
}

export function AnalysisPanel({
  onAnalyse,
  onChangeVideo,
  modelReady,
  videoReady,
  progress,
  samples,
  error,
}: Props) {
  const busy = progress !== null
  const summary = samples && samples.length > 0 ? summarise(samples) : null
  const trusted = summary ? summary.confidence >= TRUSTWORTHY_CONFIDENCE : true

  return (
    <>
      <div className="controls">
        <button
          className="btn btn-primary"
          onClick={onAnalyse}
          disabled={!modelReady || !videoReady || busy}
        >
          {buttonLabel(modelReady, videoReady, progress)}
        </button>

        <button className="btn btn-secondary" onClick={onChangeVideo} disabled={busy}>
          Load another video
        </button>
      </div>

      {busy && (
        <div className="meter" role="progressbar" aria-valuenow={Math.round(progress * 100)}>
          <div className="meter-fill" style={{ width: `${progress * 100}%` }} />
        </div>
      )}

      {error && <p className="notice">Analysis halted: {error}. Reload and run it again.</p>}

      {summary && (
        <>
          <section className="readouts">
            <div className="readout">
              <span className="readout-label">Frames measured</span>
              <span className="readout-value">{summary.count}</span>
            </div>

            <div className="readout">
              <span className="readout-label">Deepest knee bend</span>
              <span className="readout-value">{summary.deepestKnee.toFixed(1)}&deg;</span>
            </div>

            <div className="readout" data-trust={trusted ? 'ok' : 'low'}>
              <span className="readout-label">How well we saw you</span>
              <span className="readout-value">{summary.confidence.toFixed(2)}</span>
            </div>
          </section>

          {!trusted && (
            <p className="advice">
              Half of those joints were guessed, not seen. Film again from the side, standing
              further back, with your whole body in frame.
            </p>
          )}
        </>
      )}
    </>
  )
}
