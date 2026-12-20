import { Button } from '../../../shared/ui/Button'
import { Meter } from '../../../shared/ui/Meter'
import { Notice } from '../../../shared/ui/Notice'
import type { SetAnalysis } from '../domain/analysis'
import type { SetReview } from '../domain/review'
import type { FrameSample } from '../domain/types'
import { Explanation } from './Explanation'
import { FixCard } from './FixCard'
import { RepChecksPanel } from './RepChecksPanel'
import { RepTable } from './RepTable'
import { SetupCard } from './SetupCard'
import { SignalChart } from './SignalChart'

type Props = {
  onAnalyse: () => void
  onChangeVideo: () => void
  modelReady: boolean
  videoReady: boolean
  progress: number | null
  analysis: SetAnalysis | null
  review: SetReview | null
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
  review,
  samples,
  error,
}: Props) {
  const busy = progress !== null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="primary"
          fullWidth
          onClick={onAnalyse}
          disabled={!modelReady || !videoReady || busy}
        >
          {buttonLabel(modelReady, videoReady, progress)}
        </Button>
        <Button fullWidth onClick={onChangeVideo} disabled={busy}>
          Load another video
        </Button>
      </div>

      {busy && <Meter label="Analysis progress" value={progress} />}

      {error && <Notice>Analysis halted: {error}. Reload and run it again.</Notice>}

      {analysis && (
        <>
          {review?.fix && <FixCard fix={review.fix} />}

          {review && <SetupCard framing={review.framing} />}

          {review && <RepChecksPanel reps={review.reps} results={analysis.reps} />}

          <RepTable analysis={analysis} />

          {samples && samples.length > 0 && <SignalChart samples={samples} reps={analysis.reps} />}

          {analysis.advice && <Notice variant="info">{analysis.advice}</Notice>}

          {analysis.reps.length > 0 && <Explanation analysis={analysis} />}
        </>
      )}
    </div>
  )
}
