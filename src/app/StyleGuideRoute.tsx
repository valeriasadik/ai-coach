import { lazy, Suspense } from 'react'

// Marked pure so the bundler can drop it when the route is compiled out of production.
const StyleGuidePage = /* @__PURE__ */ lazy(() => import('../pages/StyleGuidePage'))

export function StyleGuideRoute() {
  return (
    <Suspense fallback={null}>
      <StyleGuidePage />
    </Suspense>
  )
}
