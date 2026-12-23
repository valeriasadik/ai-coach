/**
 * How to film so the numbers can be trusted. Each tip is the condition one of
 * the measurements depends on; the set-up check after grading tests the same
 * things, so these are a promise, not decoration.
 */
const TIPS = [
  [
    'From the side',
    'Side-on to the phone, square to it. Depth and trunk angle are measured in profile.',
  ],
  [
    'Head to feet, the whole time',
    'Your height is turned into cm from head to floor, so neither may leave the frame.',
  ],
  [
    'Stand still for 2 seconds first',
    'The coach measures your height and where each rep starts from standing.',
  ],
  ['About 2–3 m away, phone upright', 'You should fill half or more of the frame height.'],
  [
    'Phone propped up, not held',
    'At hip height and level. If the phone moves, your feet seem to move.',
  ],
  [
    'Good light, one person',
    'Light in front of you, plain background, fitted clothes, nobody else in frame.',
  ],
  ['Normal speed, one set per video', 'No slow motion: rep times come from the video clock.'],
] as const

function TipList() {
  return (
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
  )
}

/**
 * Open before a video is chosen, folded once one is, so the tips are there
 * when they matter and out of the way when they do not.
 */
export function FilmingTips({ folded = false }: { folded?: boolean }) {
  if (folded) {
    return (
      <details className="rounded-control bg-ground/40 px-4 py-3">
        <summary className="cursor-pointer text-label font-medium text-accent">
          How to film for accurate numbers
        </summary>
        <div className="mt-3">
          <TipList />
        </div>
      </details>
    )
  }

  return (
    <section aria-label="How to film" className="rounded-control bg-ground/40 p-4">
      <h3 className="m-0 mb-3 text-label font-semibold">For accurate numbers</h3>
      <TipList />
    </section>
  )
}
