import { afterEach } from 'vitest'
import '@testing-library/jest-dom/vitest'

// Without Vitest globals, Testing Library cannot register its own cleanup, so
// every rendered tree would leak into the next test. Only needed (and only
// possible) in files that run under jsdom; node-environment tests have no DOM.
if (typeof document !== 'undefined') {
  const { cleanup } = await import('@testing-library/react')
  afterEach(cleanup)
}
