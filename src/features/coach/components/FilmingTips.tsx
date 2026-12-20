/** Where to put the phone, before the first clip. The set-up check repeats this after. */
const TIPS = [
  ['From the side', 'Stand side-on to the phone: the squat is measured in profile.'],
  ['Whole body', 'Head to feet in frame for the whole set, about 2 m away.'],
  ['Phone still', 'Prop it on something at hip height. Do not hold it.'],
  ['Good light', 'Light in front of you, a plain background, fitted clothes.'],
] as const

export function FilmingTips() {
  return (
    <section aria-label="How to film" className="rounded-card bg-surface p-5">
      <h2 className="m-0 mb-3 text-section font-semibold">How to film</h2>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {TIPS.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-caption font-semibold text-accent"
            >
              {i + 1}
            </span>
            <span className="text-label">
              <strong className="font-semibold">{title}.</strong>{' '}
              <span className="text-ink-soft">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
