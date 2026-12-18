import { clsx } from 'clsx'
import type { ComponentPropsWithRef } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'danger'

type ButtonProps = ComponentPropsWithRef<'button'> & {
  /** primary: what the screen is for. secondary: available. danger: destroys something. */
  variant?: ButtonVariant
  fullWidth?: boolean
  /** A smaller button for actions inside rows and cards. */
  compact?: boolean
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-yellow text-ink',
  secondary: 'bg-paper text-ink enabled:hover:bg-blue enabled:hover:text-paper',
  danger: 'bg-red text-ink',
}

/** The button physically moves under the press: motion that answers an action. */
export function Button({
  variant = 'secondary',
  fullWidth = false,
  compact = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        'inline-flex items-center justify-center gap-2 border-3 border-ink font-ui font-bold tracking-button uppercase shadow-hard transition duration-60 ease-out',
        'enabled:cursor-pointer enabled:active:translate-1 enabled:active:shadow-pressed',
        'disabled:cursor-not-allowed disabled:bg-bone disabled:text-ink-soft disabled:shadow-none',
        compact ? 'min-h-10 px-2.5 text-xs' : 'min-h-12 px-6 text-button',
        fullWidth && 'w-full',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  )
}
