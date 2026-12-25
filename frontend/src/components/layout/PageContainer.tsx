import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface PageContainerProps {
  children: ReactNode
  className?: string
  /** Full content width, for workspaces such as the graph; otherwise the standard reading width. */
  wide?: boolean
}

/** Shared content width and horizontal padding, so the header and page content stay aligned. */
export function PageContainer({ children, className, wide = false }: PageContainerProps) {
  return <div className={cn('mx-auto w-full', wide ? 'px-4 lg:px-5' : 'max-w-7xl px-6 lg:px-8', className)}>{children}</div>
}
