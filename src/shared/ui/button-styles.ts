export type ButtonVariant = 'primary' | 'secondary' | 'danger'

/** Shared with elements that must look like a button but are not one, such as a file picker label. */
export const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold transition duration-150 ease-out enabled:cursor-pointer enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50'

export const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent',
  secondary: 'border border-line bg-surface text-ink enabled:hover:border-ink-soft',
  danger: 'bg-danger text-surface',
}
