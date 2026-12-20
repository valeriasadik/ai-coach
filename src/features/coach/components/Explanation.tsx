import { useState } from 'react'
import { Button } from '../../../shared/ui/Button'
import { Notice } from '../../../shared/ui/Notice'
import { Panel } from '../../../shared/ui/Panel'
import { explainSet, explanationsLeft } from '../data/explain-client'
import type { SetAnalysis } from '../domain/analysis'

/**
 * The optional words. A button rather than something that runs on its own:
 * the table above is the product and it is already complete; this only
 * rephrases it. Most people will not press it, which is why it can be free.
 */
export function Explanation({ analysis }: { analysis: SetAnalysis }) {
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
      <Panel title="In words">
        <p className="m-0 text-body leading-relaxed">{text}</p>
        <p className="m-0 mt-3 text-caption text-ink-soft">
          Written from the numbers above. Only those numbers were sent; your video stayed here.
        </p>
      </Panel>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <Button fullWidth onClick={run} disabled={busy}>
        {busy ? 'Writing…' : 'Explain this set'}
      </Button>
      {error ? (
        <Notice>{error}</Notice>
      ) : (
        <p className="m-0 text-center text-caption text-ink-soft">
          Optional. Sends the numbers, never the video. {explanationsLeft()} left today.
        </p>
      )}
    </div>
  )
}
