import type { SetAnalysis } from '../lib/analysis'
import type { FrameSample } from '../types'
import { Explanation } from './Explanation'
import { SignalChart } from './SignalChart'
import { RepTable } from './RepTable'

type Props = {
  onAnalyse: () => void
  onChangeVideo: () => void
  modelReady: boolean
  videoReady: boolean
  progress: number | null
  analysis: SetAnalysis | null
  samples: FrameSample[] | null
  error: string | null
}

function buttonLabel(modelReady: boolean, videoReady: boolean, progress: number | null): string {
  if (progress !== null) return `Analysing ${Math.round(progress * 100)}%`
  if (!modelReady) return 'Loading the model'
  if (!videoReady) return 'Loading the video'
  return 'Analyse this video'
}

export function AnalysisPanel({
  onAnalyse,
  onChangeVideo,
  modelReady,
  videoReady,
  progress,
  analysis,
  samples,
  error,
}: Props) {
  const busy = progress !== null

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

      {analysis && (
        <>
          {samples && samples.length > 0 && (
            <SignalChart samples={samples} reps={analysis.reps} />
          )}

          <RepTable analysis={analysis} />

          {analysis.reps.length > 0 && <Explanation analysis={analysis} />}

          {analysis.advice && <p className="advice">{analysis.advice}</p>}

          <p className="footnote">
            Seen with confidence {analysis.meanConfidence.toFixed(2)}.
          </p>
        </>
      )}
    </>
  )
}
