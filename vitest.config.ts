import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Everything under src/lib is deliberately free of React and of the DOM,
    // so the tests need no browser and no jsdom. That is the point of the
    // split: the rules of the product can be checked in milliseconds.
    environment: 'node',
    include: ['src/**/*.test.ts', 'api/**/*.test.ts'],
  },
})
