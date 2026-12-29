/** Stroke icons drawn inline so they take the text colour. Decorative: always aria-hidden. */
const PATHS = {
  scale: (
    <>
      <path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" />
      <path d="M9 9.5a4 4 0 0 1 6 0" />
      <path d="M12 9.5l1-1.5" />
    </>
  ),
  ruler: (
    <>
      <path d="M3 15.5 15.5 3 21 8.5 8.5 21z" />
      <path d="M7 12l2 2M10 9l1.5 1.5M13 6l2 2" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10.5 5-3v9l-5-3z" />
    </>
  ),
  dumbbell: <path d="M6.5 7v10M17.5 7v10M3 9.5v5M21 9.5v5M6.5 12h11" />,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name]}
    </svg>
  )
}
