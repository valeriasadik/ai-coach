import { useState } from 'react'
import type { SetAnalysis } from '../domain/analysis'
import { explainSet, explanationsLeft } from '../data/explain-client'

type Props = {
  analysis: SetAnalysis
}

/**
 * The optional words.
 *
 * Deliberately a button rather than something that runs on its own. The table
 * above is the product and it is already complete; this only rephrases it. Most
 * people will not press it, which is exactly why the feature can be free.
 */
export function Explanation({ analysis }: Props) {
  const [text, setText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    setError(null)

    try {
      setText(await explainSet(analysis))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  if (text) {
    return (
      <section className="explanation">
        <p>{text}</p>
        <p className="explanation-note">
          Written from the numbers above. Only those numbers were sent - your video stayed here.
        </p>
      </section>
    )
  }

  return (
    <div className="explain-row">
      <button className="btn btn-secondary" onClick={run} disabled={busy}>
        {busy ? 'Writing' : 'Explain this set'}
      </button>

      {error ? (
        <p className="explain-note explain-error">{error}</p>
      ) : (
        <p className="explain-note">
          Optional. Sends the numbers, never the video. {explanationsLeft()} left today.
        </p>
      )}
    </div>
  )
}
