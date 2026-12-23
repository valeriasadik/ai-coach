import { clsx } from 'clsx'
import type { FramingReport, FramingStatus } from '../domain/framing'
import { Panel } from '../../../shared/ui/Panel'
import { Tag } from '../../../shared/ui/Tag'

const WORDS: Record<FramingStatus, string> = {
  ok: 'OK',
  fix: 'Change',
  unknown: 'Not judged',
}

type Props = {
  framing: FramingReport
  /** False when the set could not be told apart from the rest of the clip. */
  setFound: boolean
}

/**
 * How the clip was filmed. "Not judged" is shown as such: the card never
 * reassures about something it could not see.
 */
export function SetupCard({ framing, setFound }: Props) {
  const toChange = framing.checks.filter((check) => check.status === 'fix').length

  return (
    <Panel
      title="Set-up"
      aside={
        <Tag variant={toChange === 0 ? 'accent' : 'neutral'}>
          {toChange === 0 ? 'Looks right' : `${toChange} to change`}
        </Tag>
      }
    >
      <ul className="m-0 flex list-none flex-col p-0">
        {framing.checks.map((check) => (
          <li key={check.id} className="border-t border-line py-2.5 first:border-t-0 first:pt-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-label font-medium">{check.label}</span>
              <span
                className={clsx(
                  'shrink-0 text-caption',
                  check.status === 'fix' ? 'font-semibold' : 'text-ink-soft',
                )}
              >
                {WORDS[check.status]}
              </span>
            </div>
            <p className="m-0 mt-0.5 text-caption text-ink-soft">{check.detail}</p>
          </li>
        ))}
      </ul>
      {!setFound && (
        <p className="m-0 mt-3 text-caption text-ink-soft">
          We could not tell your set from the walk to the phone, so the whole clip was used.
        </p>
      )}
      {!framing.ready && (
        <p className="m-0 mt-3 text-caption text-ink-soft">
          Results below still count, but checks that need a better set-up show as not measured.
        </p>
      )}
    </Panel>
  )
}
