import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type SheetProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * A bottom sheet for a short task, such as logging today's weight.
 *
 * On open, focus moves to the field marked `data-autofocus`, else the first one; Tab stays inside; Escape, the
 * Close button and the scrim close it; focus then goes back to whatever
 * opened it. On wide screens it becomes a centred card.
 */
export function Sheet({ open, title, onClose, children }: SheetProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const first =
      panelRef.current?.querySelector<HTMLElement>('[data-autofocus]') ??
      panelRef.current?.querySelector<HTMLElement>('input, select, textarea')
    ;(first ?? panelRef.current)?.focus()
    return () => previouslyFocused?.focus()
  }, [open])

  if (!open) return null

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key !== 'Tab' || !panelRef.current) return
    const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (element) => !element.hasAttribute('disabled'),
    )
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 bg-scrim" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-sheet bg-surface px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-left text-ink shadow-sheet sm:rounded-card sm:pt-6"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line sm:hidden"
        />
        <header className="mb-5 flex items-center justify-between gap-4">
          <h2 id={titleId} className="m-0 text-heading font-bold tracking-title">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 cursor-pointer rounded-control px-2 text-body font-medium text-ink-soft hover:text-ink"
          >
            Close
          </button>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  )
}
