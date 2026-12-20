import type { Fix } from '../domain/fix'

const HEADINGS: Record<Fix['kind'], string> = {
  fix: 'One thing to work on',
  none: 'This set',
  unmeasured: 'Could not measure',
}

/** The single message a trainer would give after the set. Chosen by rules, not a model. */
export function FixCard({ fix }: { fix: Fix }) {
  return (
    <section aria-label={HEADINGS[fix.kind]} className="rounded-card bg-surface p-5">
      <p className="m-0 text-label font-medium text-ink-soft">{HEADINGS[fix.kind]}</p>
      <p className="m-0 mt-2 text-section leading-snug font-semibold">{fix.text}</p>
    </section>
  )
}
