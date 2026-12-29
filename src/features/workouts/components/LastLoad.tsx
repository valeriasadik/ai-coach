import { formatLoad } from '../domain/load'
import type { LoadMeaning } from '../domain/exercises'
import type { SessionPoint } from '../domain/timeline'

type LastLoadProps = { last: SessionPoint | null; loadMeaning: LoadMeaning }

/** What was lifted last time, on the right of an exercise. */
export function LastLoad({ last, loadMeaning }: LastLoadProps) {
  if (!last) return <p className="m-0 shrink-0 text-label text-ink-soft">Not done yet</p>

  const details = [
    last.reps.length > 0 && `${last.reps.join(', ')} reps`,
    last.differentSetup && 'Different machine',
  ].filter(Boolean)

  return (
    <div className="shrink-0 text-right tabular-nums">
      <p className="m-0 text-caption text-ink-soft">
        {loadMeaning === 'assistance' ? 'Last assistance' : 'Last'}
      </p>
      <p className="m-0 text-section font-semibold">{formatLoad(last.load)}</p>
      {details.length > 0 && (
        <p className="m-0 text-caption text-ink-soft">{details.join(' · ')}</p>
      )}
    </div>
  )
}
