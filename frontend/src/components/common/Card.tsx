import type { ReactNode, Ref } from 'react'
import { cn } from '../../utils/cn'

interface CardProps {
  children: ReactNode
  /** Padding, layout and other extras. The card itself has no padding. */
  className?: string
  as?: 'div' | 'section' | 'article'
  'aria-labelledby'?: string
  ref?: Ref<HTMLElement>
}

export function Card({
  children,
  className,
  as: Component = 'div',
  'aria-labelledby': labelledBy,
  ref,
}: CardProps) {
  return (
    <Component
      ref={ref as Ref<HTMLDivElement>}
      aria-labelledby={labelledBy}
      className={cn('rounded-xl border border-border/70 bg-surface shadow-card', className)}
    >
      {children}
    </Component>
  )
}
