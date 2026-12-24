import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

type ButtonVariant = 'primary' | 'secondary' | 'inverse' | 'ghost'
type ButtonSize = 'sm' | 'md'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-hover focus-visible:outline-accent',
  secondary:
    'border border-border bg-surface text-text hover:bg-surface-muted focus-visible:outline-accent',
  inverse: 'bg-surface text-primary hover:bg-surface-muted focus-visible:outline-white',
  ghost: 'text-muted hover:bg-surface-muted hover:text-text focus-visible:outline-accent',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3 text-xs',
  md: 'h-9 gap-2 px-4 text-sm',
}

const BASE_CLASSES =
  'inline-flex items-center justify-center rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50'

interface ButtonLinkProps {
  to: string
  children: ReactNode
  variant?: ButtonVariant
  /** Rendered after the label, i.e. on the left in RTL. */
  icon?: LucideIcon
}

/** A router link styled as a button, for navigation actions. */
export function ButtonLink({ to, children, variant = 'primary', icon: Icon }: ButtonLinkProps) {
  return (
    <Link to={to} className={cn(BASE_CLASSES, SIZE_CLASSES.md, VARIANT_CLASSES[variant])}>
      {children}
      {Icon && <Icon className="size-4" aria-hidden="true" />}
    </Link>
  )
}

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  /** Rendered before the label, i.e. on the right in RTL. */
  icon?: LucideIcon
}

/** A button for in-page actions. */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(BASE_CLASSES, SIZE_CLASSES[size], VARIANT_CLASSES[variant])}
      {...props}
    >
      {Icon && <Icon className="size-4" aria-hidden="true" />}
      {children}
    </button>
  )
}
