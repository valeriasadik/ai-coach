import { clsx } from 'clsx'
import { NavLink } from 'react-router'
import { Icon, type IconName } from './icons'

export type NavItem = { to: string; label: string; icon: IconName }

/**
 * Bottom tab bar on phones, where the thumb is; a top bar from 640px up.
 * The safe-area padding keeps the tabs clear of the iPhone home indicator.
 */
export function Nav({ items }: { items: readonly NavItem[] }) {
  return (
    <nav
      aria-label="Main"
      className={clsx(
        'fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]',
        'sm:static sm:border-t-0 sm:border-b sm:pb-0',
      )}
    >
      <div className="mx-auto flex max-w-measure items-stretch px-3 sm:items-center sm:gap-6 sm:px-6">
        <span className="hidden text-lg font-bold tracking-title sm:block">AI Coach</span>
        <ul className="m-0 flex flex-1 list-none p-0 sm:flex-none sm:gap-1 sm:py-2">
          {items.map((item) => (
            <li key={item.to} className="flex-1 sm:flex-none">
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  clsx(
                    'flex min-h-14 flex-col items-center justify-center gap-1 rounded-control text-caption font-medium no-underline sm:min-h-10 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm',
                    isActive ? 'font-semibold text-accent' : 'text-ink-soft hover:text-ink',
                  )
                }
              >
                <Icon name={item.icon} />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
