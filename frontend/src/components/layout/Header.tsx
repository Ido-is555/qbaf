import type { ReactNode } from 'react'
import type { RouteMeta } from '../../types/navigation'
import { Breadcrumbs } from './Breadcrumbs'
import { PageContainer } from './PageContainer'

interface HeaderProps {
  meta: RouteMeta
  /** Context-specific page actions, rendered at the inline end (left in RTL). */
  actions?: ReactNode
}

export function Header({ meta, actions }: HeaderProps) {
  return (
    <header className="border-b border-border bg-surface">
      <PageContainer className="flex items-end justify-between gap-6 py-4">
        <div className="min-w-0">
          {meta.breadcrumbs.length > 0 && <Breadcrumbs items={meta.breadcrumbs} />}
          <h1 className="text-page-title font-bold text-primary">{meta.title}</h1>
          {meta.description && (
            <p className="mt-0.5 max-w-2xl text-sm text-muted">{meta.description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </PageContainer>
    </header>
  )
}
