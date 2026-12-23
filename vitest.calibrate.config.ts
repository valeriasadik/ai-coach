import { defineConfig } from 'vitest/config'

// `npm run calibrate`: prints what the coach measures on the saved clips next to
// what the trainer said. It borrows Vitest to read the clips the same way the
// tests do, but it is a report: a disagreement never makes it fail.
export default defineConfig({
  test: {
    include: ['src/features/coach/calibration/clips.report.ts'],
    disableConsoleIntercept: true,
    reporters: [['default', { summary: false }]],
  },
})
