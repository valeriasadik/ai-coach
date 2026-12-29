import { clsx } from 'clsx'
import { Outlet, useLocation } from 'react-router'
import { Nav, type NavItem } from '../shared/ui/Nav'
import { Notice } from '../shared/ui/Notice'
import { useStorageStatus } from './repository-context'

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/weigh-ins', label: 'Weigh-ins', icon: 'scale' },
  { to: '/measurements', label: 'Measures', icon: 'ruler' },
  { to: '/workouts', label: 'Workouts', icon: 'dumbbell' },
  { to: '/coach', label: 'Coach', icon: 'video' },
]

export function AppShell() {
  const storage = useStorageStatus()
  // The coach is used mid-set in a dim gym: the whole screen, nav included, goes dark.
  const gymMode = useLocation().pathname.startsWith('/coach')

  return (
    <div className={clsx('min-h-dvh bg-ground pb-nav text-ink sm:pb-0', gymMode && 'theme-dark')}>
      <Nav items={NAV_ITEMS} />
      {(!storage.persistent || storage.recoveredFromCorruptData) && (
        <div className="mx-auto max-w-measure px-6 pt-4">
          {!storage.persistent && (
            <Notice>
              Your data will not be saved on this device. Storage is blocked or unavailable.
            </Notice>
          )}
          {storage.recoveredFromCorruptData && (
            <Notice>
              Saved data could not be read, so it was set aside and the list starts empty. Nothing
              was deleted.
            </Notice>
          )}
        </div>
      )}
      <Outlet />
    </div>
  )
}
