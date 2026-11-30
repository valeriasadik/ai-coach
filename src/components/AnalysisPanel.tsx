import type { FrameSample } from '../types'

type Props = {
  onAnalyse: () => void
  modelReady: boolean
  videoReady: boolean
  progress: number | null
  samples: FrameSample[] | null
  error: string | null
}

function buttonLabel(modelReady: boolean, videoReady: boolean, progress: number | null): string {
  if (progress !== null) return `Analysing... ${Math.round(progress * 100)}%`
  if (!modelReady) return 'Loading model...'
  if (!videoReady) return 'Loading video...'
  return 'Analyse the whole video'
}

function summarise(samples: FrameSample[]) {
  const angles = samples.map((s) => s.kneeAngle)
  const confidences = samples.map((s) => s.confidence)

  return {
    count: samples.length,
    minKnee: Math.min(...angles),
    maxKnee: Math.max(...angles),
    avgConfidence: confidences.reduce((sum, c) => sum + c, 0) / confidences.length,
  }
}

export function AnalysisPanel({
  onAnalyse,
  modelReady,
  videoReady,
  progress,
  samples,
  error,
}: Props) {
  const busy = progress !== null
  const summary = samples && samples.length > 0 ? summarise(samples) : null

  return (
    <>
      <button
        onClick={onAnalyse}
        disabled={!modelReady || !videoReady || busy}
        style={{ marginTop: 12 }}
      >
        {buttonLabel(modelReady, videoReady, progress)}
      </button>

      {error && (
        <p style={{ marginTop: 12, color: '#b00020' }}>
          <strong>Error:</strong> {error}
        </p>
      )}

      {summary && (
        <p style={{ marginTop: 16, fontVariantNumeric: 'tabular-nums' }}>
          <strong>{summary.count}</strong> samples, knee{' '}
          <strong>{summary.minKnee.toFixed(1)}</strong>&deg; to{' '}
          <strong>{summary.maxKnee.toFixed(1)}</strong>&deg;, confidence{' '}
          <strong>{summary.avgConfidence.toFixed(3)}</strong>
        </p>
      )}
    </>
  )
}
