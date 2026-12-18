/**
 * Brand tokens for SVG charts. Recharts sets colours as SVG attributes, which
 * Tailwind classes cannot reach, so the design tokens are passed by name.
 * Values are CSS variables defined in tailwind.css: there are no raw colours here.
 */
export const chartTheme = {
  ink: 'var(--color-ink)',
  paper: 'var(--color-paper)',
  yellow: 'var(--color-yellow)',
  blue: 'var(--color-blue)',
  inkSoft: 'var(--color-ink-soft)',
  numberFont: 'var(--font-num)',
  axisStrokeWidth: 3,
  lineStrokeWidth: 4,
  pointStrokeWidth: 3,
  dailyPointStrokeWidth: 2,
  tickFontSize: 12,
} as const
