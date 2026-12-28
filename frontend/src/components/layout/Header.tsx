import type { ReactNode } from 'react'
import type { RouteMeta } from '../../types/navigation'
import { Breadcrumbs } from './Breadcrumbs'
import { cn } from '../../utils/cn'
import { PageContainer } from './PageContainer'

interface HeaderProps {
  meta: RouteMeta
  /** Context-specific page actions, rendered at the inline end (left in RTL). */
  actions?: ReactNode
}

export function Header({ meta, actions }: HeaderProps) {
  return (
    <header className="border-b border-border bg-surface">
      <PageContainer wide={meta.wide} className={cn('flex items-end justify-between gap-6', meta.wide ? 'py-2' : 'py-4')}>
        {/* Wide workspaces use one compact row: title first, breadcrumbs beside it. */}
        <div className={cn('min-w-0', meta.wide && 'flex flex-wrap items-baseline gap-x-4 [&_nav]:mb-0')}>
          {meta.breadcrumbs.length > 0 && <Breadcrumbs items={meta.breadcrumbs} />}
          <h1 className={cn('font-bold text-primary', meta.wide ? 'order-first text-xl' : 'text-page-title')}>{meta.title}</h1>
          {/* Wide workspaces give the space to their content; their page explains itself. */}
          {meta.description && !meta.wide && (
            <p className="mt-0.5 max-w-2xl text-sm text-muted">{meta.description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </PageContainer>
    </header>
  )
}
