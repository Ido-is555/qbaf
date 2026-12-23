import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface PageContainerProps {
  children: ReactNode
  className?: string
}

/** Shared content width and horizontal padding, so the header and page content stay aligned. */
export function PageContainer({ children, className }: PageContainerProps) {
  return <div className={cn('mx-auto w-full max-w-7xl px-6 lg:px-8', className)}>{children}</div>
}
