/**
 * Design tokens for SVG charts. Recharts and hand-drawn SVG set colours as
 * attributes, which Tailwind classes cannot reach, so the tokens are passed
 * by name. Values are the CSS variables from tailwind.css, so charts follow
 * the light and dark themes too. No raw colours here.
 */
export const chartTheme = {
  accent: 'var(--color-accent)',
  accentSoft: 'var(--color-accent-soft)',
  surface: 'var(--color-surface)',
  ink: 'var(--color-ink)',
  inkSoft: 'var(--color-ink-soft)',
  line: 'var(--color-line)',
  dot: 'var(--color-dot)',
  font: 'var(--font-ui)',
  lineStrokeWidth: 3,
  pointRadius: 5,
  pointStrokeWidth: 3,
  /** Thinner, for points that are not part of the line. */
  loosePointStrokeWidth: 1.5,
  dotRadius: 3,
  gridStrokeWidth: 1,
  tickFontSize: 11,
} as const
