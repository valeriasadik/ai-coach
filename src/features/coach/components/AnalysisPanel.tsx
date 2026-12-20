import { Button } from '../../../shared/ui/Button'
import { FocusStat } from '../../../shared/ui/FocusStat'
import { Meter } from '../../../shared/ui/Meter'
import { Notice } from '../../../shared/ui/Notice'
import { Panel } from '../../../shared/ui/Panel'
import type { SetAnalysis } from '../domain/analysis'
import { percent } from '../domain/rep-summary'
import type { FrameSample } from '../domain/types'
import { Explanation } from './Explanation'
import { RepTable } from './RepTable'
import { SignalChart } from './SignalChart'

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
  const lastRep = analysis?.reps.at(-1)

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
          {lastRep && (
            <Panel aria-label="Fatigue in this set">
              <FocusStat
                label="Rise speed, last rep vs your best"
                value={percent(lastRep.speedRatio)}
                detail={
                  <span className="text-ink-soft">
                    {analysis.reps.length} {analysis.reps.length === 1 ? 'rep' : 'reps'} · seen with
                    confidence {analysis.meanConfidence.toFixed(2)}
                  </span>
                }
              />
            </Panel>
          )}

          <RepTable analysis={analysis} />

          {samples && samples.length > 0 && <SignalChart samples={samples} reps={analysis.reps} />}

          {analysis.advice && <Notice variant="info">{analysis.advice}</Notice>}

          {analysis.reps.length > 0 && <Explanation analysis={analysis} />}
        </>
      )}
    </div>
  )
}
