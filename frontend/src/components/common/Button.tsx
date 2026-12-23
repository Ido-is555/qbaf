import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

type ButtonVariant = 'primary' | 'secondary' | 'inverse'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-hover focus-visible:outline-accent',
  secondary:
    'border border-border bg-surface text-text hover:bg-surface-muted focus-visible:outline-accent',
  inverse: 'bg-surface text-primary hover:bg-surface-muted focus-visible:outline-white',
}

const BASE_CLASSES =
  'inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'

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
    <Link to={to} className={cn(BASE_CLASSES, VARIANT_CLASSES[variant])}>
      {children}
      {Icon && <Icon className="size-4" aria-hidden="true" />}
    </Link>
  )
}
