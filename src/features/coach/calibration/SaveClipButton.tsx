import { useState } from 'react'
import { Button } from '../../../shared/ui/Button'
import { Notice } from '../../../shared/ui/Notice'
import { toClipFile, type ClipInput } from './clip-file'
import { clipNameFrom } from './clip-name'

type Props = Omit<ClipInput, 'clip'> & {
  /** Name of the video file; the clip is named after it. */
  fileName: string
}

type SaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved'; file: string }
  | { status: 'failed'; reason: string }

const LABELS: Record<SaveState['status'], string> = {
  idle: 'Save clip data',
  saving: 'Saving…',
  saved: 'Save clip data again',
  failed: 'Save clip data',
}

/** Development only: writes the clip's numbers to data/private/clips on this computer. */
export default function SaveClipButton({ fileName, ...input }: Props) {
  const [state, setState] = useState<SaveState>({ status: 'idle' })

  async function save() {
    setState({ status: 'saving' })
    try {
      const response = await fetch('/__dev/clips', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(toClipFile({ ...input, clip: clipNameFrom(fileName) })),
      })
      if (!response.ok) throw new Error(await response.text())
      setState({ status: 'saved', file: await response.text() })
    } catch (error) {
      setState({ status: 'failed', reason: error instanceof Error ? error.message : String(error) })
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button fullWidth disabled={state.status === 'saving'} onClick={() => void save()}>
        {LABELS[state.status]}
      </Button>
      {state.status === 'saved' && <Notice variant="info">Saved: {state.file}</Notice>}
      {state.status === 'failed' && <Notice>Not saved: {state.reason}</Notice>}
      <p className="m-0 text-caption text-ink-soft">
        Development only. Numbers, no video, on this computer.
      </p>
    </div>
  )
}
