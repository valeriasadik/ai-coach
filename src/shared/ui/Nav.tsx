import { clsx } from 'clsx'
import { NavLink } from 'react-router'

export type NavItem = { to: string; label: string }

/**
 * Bottom tab bar on phones, where the thumb is; a top bar from 640px up.
 * The safe-area padding keeps the tabs clear of the iPhone home indicator.
 */
export function Nav({ items }: { items: readonly NavItem[] }) {
  return (
    <nav
      aria-label="Main"
      className={clsx(
        'fixed inset-x-0 bottom-0 z-40 border-t-3 border-ink bg-paper pb-[env(safe-area-inset-bottom)]',
        'sm:static sm:border-t-0 sm:border-b-3 sm:pb-0',
      )}
    >
      <div className="mx-auto flex max-w-measure items-stretch sm:items-center sm:gap-6 sm:px-6">
        <span className="hidden font-display text-xl uppercase sm:block">AI Coach</span>
        <ul className="m-0 flex flex-1 list-none p-0 sm:flex-none sm:gap-2 sm:py-3">
          {items.map((item, index) => (
            <li
              key={item.to}
              className={clsx(
                'flex-1 sm:flex-none',
                index > 0 && 'border-l-3 border-ink sm:border-l-0',
              )}
            >
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  clsx(
                    'flex h-nav items-center justify-center px-4 text-sm font-bold tracking-tag uppercase no-underline sm:h-auto sm:min-h-10 sm:border-3 sm:border-ink',
                    isActive ? 'bg-yellow text-ink' : 'text-ink hover:bg-blue hover:text-paper',
                  )
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
