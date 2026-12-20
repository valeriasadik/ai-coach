import { clsx } from 'clsx'
import type { ComponentPropsWithRef } from 'react'
import { BUTTON_BASE, BUTTON_VARIANTS, type ButtonVariant } from './button-styles'

type ButtonProps = ComponentPropsWithRef<'button'> & {
  /** primary: what the screen is for. secondary: available. danger: destroys something. */
  variant?: ButtonVariant
  fullWidth?: boolean
  /** A smaller button for actions inside rows and cards. */
  compact?: boolean
}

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
        BUTTON_BASE,
        compact ? 'min-h-11 px-3 text-label' : 'min-h-12 px-5 text-body',
        fullWidth && 'w-full',
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  )
}
