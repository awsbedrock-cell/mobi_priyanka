import { useLang } from '../../i18n'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/utils'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-btn-primary text-btn-primary-fg shadow-brand hover:bg-btn-primary-hover active:translate-y-px',
  secondary: 'bg-btn-secondary text-btn-secondary-fg hover:bg-btn-secondary-hover',
  outline: 'border border-border-strong bg-surface text-text shadow-[0_1px_0_rgb(22_17_34/0.05)] hover:bg-surface-muted active:translate-y-px',
  ghost: 'text-text-muted hover:bg-surface-muted hover:text-text',
  danger: 'bg-btn-danger text-btn-danger-fg hover:opacity-90',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 gap-1.5 px-3 text-[12.5px]',
  md: 'h-9 gap-2 px-3.5 text-[13px]',
  lg: 'h-12 gap-2 px-5 text-[15px]',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: ReactNode
  iconRight?: ReactNode
  block?: boolean
}

export function Button({ variant = 'primary', size = 'md', icon, iconRight, block, className, children, type = 'button', ...rest }: ButtonProps) {
  const { tx } = useLang()
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-button font-semibold transition-[background-color,box-shadow,transform] disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {tx(children)}
      {iconRight}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  tone?: 'default' | 'danger' | 'primary'
  bordered?: boolean
}

export function IconButton({ label, tone = 'default', bordered, className, children, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control transition-colors disabled:opacity-50',
        tone === 'default' && 'text-text-muted hover:bg-surface-muted hover:text-text',
        tone === 'danger' && 'text-error hover:bg-error-soft',
        tone === 'primary' && 'text-primary hover:bg-primary-soft',
        bordered && 'border border-border-strong bg-surface shadow-[0_1px_0_rgb(22_17_34/0.05)]',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
