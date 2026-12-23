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
  analysis: SetAnalysis
  review: SetReview
  samples: readonly FrameSample[]
}

/** Everything under the replay: the fix, how it was filmed, and each rep in detail. */
export function AnalysisPanel({ analysis, review, samples }: Props) {
  return (
    <div className="flex flex-col gap-4">
      {review.fix && <FixCard fix={review.fix} />}
      <SetupCard framing={review.framing} setFound={review.window !== null} />
      <RepChecksPanel reps={review.reps} results={analysis.reps} />
      <RepTable analysis={analysis} />
      {samples.length > 0 && <SignalChart samples={[...samples]} reps={analysis.reps} />}
      {analysis.advice && <Notice variant="info">{analysis.advice}</Notice>}
      {analysis.reps.length > 0 && <Explanation analysis={analysis} />}
    </div>
  )
}
