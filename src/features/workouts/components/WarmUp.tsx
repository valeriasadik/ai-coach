import { Icon } from '../../../shared/ui/icons'
import type { WarmUpItem } from '../domain/training-plan'
import { DemoLink } from './DemoLink'

/** Folded by default: it is the same every day, and the workout is what the screen is for. */
export function WarmUp({ items }: { items: readonly WarmUpItem[] }) {
  if (items.length === 0) return null

  return (
    <details className="group rounded-card bg-surface px-5">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between text-section font-semibold">
        Warm-up
        <span className="flex items-center gap-2 text-label font-medium text-ink-soft">
          {items.length} exercises
          <span className="transition duration-150 group-open:rotate-180">
            <Icon name="chevronDown" size={18} />
          </span>
        </span>
      </summary>
      <ul className="m-0 list-none p-0 pb-3">
        {items.map((item) => (
          <li
            key={item.name}
            className="flex min-h-14 items-center justify-between gap-4 border-t border-line py-1"
          >
            <div>
              <p className="m-0 text-sm font-medium">{item.name}</p>
              {(item.dose || item.optional) && (
                <p className="m-0 text-caption text-ink-soft">{item.dose ?? 'Optional'}</p>
              )}
            </div>
            {item.demoUrl && <DemoLink url={item.demoUrl} name={item.name} />}
          </li>
        ))}
      </ul>
    </details>
  )
}
