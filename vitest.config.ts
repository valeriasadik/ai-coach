import { defineConfig } from 'vitest/config'

// Weigh-ins belong to calendar days, so date logic depends on the time zone.
// Pin it so every machine and CI run gives the same results, and pick one with
// daylight-saving changes so those edge cases are actually exercised.
process.env.TZ = 'Europe/Madrid'

export default defineConfig({
  test: {
    // Everything under a `domain/` or `lib/` folder is deliberately free of
    // React and of the DOM, so those tests need no browser and no jsdom. That
    // is the point of the split: the rules of the product can be checked in
    // milliseconds. Node stays the default environment.
    //
    // A test that renders components opts in to jsdom for that file alone,
    // with `// @vitest-environment jsdom` as its first line.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'api/**/*.test.ts'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
