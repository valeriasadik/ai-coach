import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button'

type ConfirmDialogProps = {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  cancelLabel?: string
  /** danger for deleting or replacing data, primary otherwise. */
  tone?: 'primary' | 'danger'
  onConfirm: () => void
  onCancel: () => void
}

/**
 * A modal question with two answers.
 *
 * Focus starts on Cancel, so an accidental Enter never destroys anything, is
 * kept inside the dialog while it is open, and goes back to where it was when
 * the dialog closes. Escape cancels.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'primary',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    cancelRef.current?.focus()
    return () => previouslyFocused?.focus()
  }, [open])

  if (!open) return null

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onCancel()
      return
    }
    if (event.key !== 'Tab') return
    // Two buttons: Tab and Shift+Tab simply alternate between them.
    event.preventDefault()
    const next = document.activeElement === cancelRef.current ? confirmRef : cancelRef
    next.current?.focus()
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-scrim p-6">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onKeyDown={handleKeyDown}
        className="w-full max-w-md rounded-card bg-surface p-6 text-left text-ink shadow-dialog"
      >
        <h2 id={titleId} className="m-0 mb-2 text-section font-semibold">
          {title}
        </h2>
        <div id={descriptionId} className="mb-6 text-body text-ink-soft">
          {children}
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button ref={cancelRef} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button ref={confirmRef} variant={tone} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
