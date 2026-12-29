import type {} from '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// Only for files that run under jsdom. Domain tests have no DOM, and loading
// these for every one of them was most of the time the suite took.
if (typeof document !== 'undefined') {
  await import('@testing-library/jest-dom/vitest')
  // jsdom has no layout, so it does not scroll and complains on every navigation.
  window.scrollTo = () => {}
  // Without Vitest globals, Testing Library cannot register its own cleanup, so
  // every rendered tree would leak into the next test.
  const { cleanup } = await import('@testing-library/react')
  afterEach(cleanup)
}
