import { lazy, Suspense } from 'react'

// The coach pulls in MediaPipe; nobody logging a weight should download it.
const CoachPage = lazy(() => import('../features/coach/CoachPage'))

export function CoachRoute() {
  return (
    <Suspense fallback={<p className="p-6 text-center">Loading the coach…</p>}>
      <CoachPage />
    </Suspense>
  )
}
