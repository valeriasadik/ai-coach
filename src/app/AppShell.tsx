import { Outlet } from 'react-router'
import { Nav, type NavItem } from '../shared/ui/Nav'
import { Notice } from '../shared/ui/Notice'
import { useStorageStatus } from './repository-context'

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/weigh-ins', label: 'Weigh-ins' },
  { to: '/measurements', label: 'Measures' },
  { to: '/coach', label: 'Coach' },
]

export function AppShell() {
  const storage = useStorageStatus()

  return (
    <div className="min-h-dvh pb-nav sm:pb-0">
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
