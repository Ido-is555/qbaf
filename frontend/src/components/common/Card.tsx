import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface CardProps {
  children: ReactNode
  /** Padding, layout and other extras. The card itself has no padding. */
  className?: string
  as?: 'div' | 'section' | 'article'
}

export function Card({ children, className, as: Component = 'div' }: CardProps) {
  return (
    <Component
      className={cn('rounded-xl border border-border/70 bg-surface shadow-card', className)}
    >
      {children}
    </Component>
  )
}
